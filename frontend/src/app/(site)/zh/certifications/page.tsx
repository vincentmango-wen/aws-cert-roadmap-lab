import React from "react";
import { CertificationsPage } from "@/components/certifications/CertificationsPage";
import { certificationsMetadata } from "@/contents/certifications/metadata";

export const metadata = certificationsMetadata("zh");
export default function Page() { return <CertificationsPage locale="zh" />; }
