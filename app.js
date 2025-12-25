import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-storage.js";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";
import { storage, db } from "./firebase.js";

const form = document.getElementById("upload-form");
const fileInput = document.getElementById("photo");
const messageInput = document.getElementById("message");
const previewImg = document.getElementById("preview-img");
const previewPlaceholder = document.getElementById("preview-placeholder");
const fileName = document.getElementById("file-name");
const fileMeta = document.getElementById("file-meta");
const charCount = document.getElementById("char-count");
const progressBar = document.getElementById("progress-bar");
const statusText = document.getElementById("status-text");
const result = document.getElementById("result");
const submitBtn = document.getElementById("submit-btn");

let selectedFile = null;
let uploading = false;

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / Math.pow(1024, exponent);
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[exponent]}`;
};

const setStatus = (message, tone) => {
  statusText.textContent = message;
  statusText.classList.remove("is-error", "is-success");
  if (tone === "error") statusText.classList.add("is-error");
  if (tone === "success") statusText.classList.add("is-success");
};

const setUploadingState = (value) => {
  uploading = value;
  submitBtn.disabled = value || !selectedFile;
  fileInput.disabled = value;
  messageInput.disabled = value;
};

const updateCharCount = () => {
  charCount.textContent = `${messageInput.value.length} / 280`;
};

const resetPreview = () => {
  previewImg.classList.remove("is-visible");
  previewImg.removeAttribute("src");
  previewPlaceholder.style.display = "block";
  fileName.textContent = "未選択";
  fileMeta.textContent = "写真を選択してください。";
};

const updatePreview = (file) => {
  previewPlaceholder.style.display = "none";
  previewImg.src = URL.createObjectURL(file);
  previewImg.classList.add("is-visible");
  previewImg.onload = () => URL.revokeObjectURL(previewImg.src);
  fileName.textContent = file.name;
  const typeLabel = file.type ? file.type.replace("image/", "") : "image";
  fileMeta.textContent = `${formatBytes(file.size)} • ${typeLabel}`;
};

const updateSubmitState = () => {
  submitBtn.disabled = uploading || !selectedFile;
};

fileInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  result.innerHTML = "";
  if (!file) {
    selectedFile = null;
    resetPreview();
    updateSubmitState();
    return;
  }

  if (!file.type.startsWith("image/")) {
    setStatus("画像ファイルを選択してください。", "error");
    fileInput.value = "";
    selectedFile = null;
    resetPreview();
    updateSubmitState();
    return;
  }

  selectedFile = file;
  setStatus("写真を選択しました。メッセージは任意です。", "success");
  updatePreview(file);
  updateSubmitState();
});

messageInput.addEventListener("input", () => {
  updateCharCount();
  updateSubmitState();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!selectedFile) {
    setStatus("写真を選択してください。", "error");
    return;
  }

  const safeName = selectedFile.name.replace(/[^\w.-]+/g, "_");
  const randomSuffix =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2, 10);
  const storagePath = `photo-messages/${Date.now()}-${randomSuffix}-${safeName}`;
  const fileRef = ref(storage, storagePath);

  setUploadingState(true);
  setStatus("Storageにアップロード中...", null);
  progressBar.style.width = "0%";

  const uploadTask = uploadBytesResumable(fileRef, selectedFile, {
    contentType: selectedFile.type,
  });

  uploadTask.on(
    "state_changed",
    (snapshot) => {
      const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
      progressBar.style.width = `${progress.toFixed(0)}%`;
    },
    (error) => {
      setStatus(`アップロードに失敗しました: ${error.message}`, "error");
      setUploadingState(false);
    },
    async () => {
      try {
        const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
        const trimmedMessage = messageInput.value.trim();
        const payload = {
          imageUrl: downloadUrl,
          storagePath,
          fileName: selectedFile.name,
          contentType: selectedFile.type || null,
          size: selectedFile.size,
          createdAt: serverTimestamp(),
        };
        if (trimmedMessage) {
          payload.message = trimmedMessage;
        }

        const docRef = await addDoc(collection(db, "photoMessages"), payload);

        setStatus("アップロード完了。Firestoreに保存しました。", "success");
        result.innerHTML = "";
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.target = "_blank";
        link.rel = "noreferrer";
        link.textContent = "アップロードした画像を開く";
        const meta = document.createElement("span");
        meta.textContent = `Firestoreドキュメント: ${docRef.id}`;
        result.append(link, meta);

        form.reset();
        selectedFile = null;
        resetPreview();
        updateCharCount();
        updateSubmitState();
      } catch (error) {
        setStatus(`Firestoreへの保存に失敗しました: ${error.message}`, "error");
      } finally {
        setUploadingState(false);
      }
    }
  );
});

updateCharCount();
resetPreview();
