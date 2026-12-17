import React, { useRef } from "react";
import { CloudUploadOutlined, ArrowRightOutlined } from "@ant-design/icons";
export default function PdfUploader({
  api,
  disabled,
  onReady,
  uploading,
  setUploading,
  setError,
}) {
  const picker = useRef();
  async function upload(file, sample = false) {
    if (disabled || (!file && !sample)) return;
    setError("");
    setUploading(true);
    try {
      const data = new FormData();
      if (sample) {
        const pdf = await fetch(api + "/sample.pdf");
        file = new File([await pdf.blob()], "Harbor Studio.pdf", {
          type: "application/pdf",
        });
      }
      if (file.size > 10485760) throw Error("Choose a PDF under 10 MB.");
      data.append("file", file);
      const r = await fetch(api + "/upload", { method: "POST", body: data });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      onReady({ ...result, name: file.name, sample });
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  }
  return (
    <>
      <input
        hidden
        type="file"
        accept=".pdf"
        ref={picker}
        onChange={(e) => {
          upload(e.target.files[0]);
          e.target.value = "";
        }}
      />
      <button
        className="drop"
        disabled={disabled}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files[0]);
        }}
        onClick={() => picker.current.click()}
      >
        <CloudUploadOutlined />
        <b>{uploading ? "Reading PDF…" : "Upload a PDF"}</b>
        <small>Drop here or browse · 10 MB</small>
      </button>
      <button
        className="sample"
        disabled={disabled}
        onClick={() => upload(null, true)}
      >
        Try sample PDF <ArrowRightOutlined />
      </button>
    </>
  );
}
