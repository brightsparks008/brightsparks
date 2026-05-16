import { notFound } from "next/navigation";
import { ApiReferenceClient } from "./api-reference-client";

export default function ApiReferencePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <ApiReferenceClient showDownloadButton />;
}
