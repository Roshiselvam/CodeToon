import React from "react";
import { DEVELOPER_NAME } from "../lib/appInfo";
import "../css/credit.css";

export default function DeveloperCredit() {
  return <div className="developer-credit" aria-label={`Developed by ${DEVELOPER_NAME}`}><span aria-hidden="true">&lt;/&gt;</span> Developed by <strong>{DEVELOPER_NAME}</strong></div>;
}
