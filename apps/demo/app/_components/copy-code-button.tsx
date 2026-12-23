"use client";

import { useState } from "react";

import styles from "./copy-code-button.module.css";

type CopyResult = "copied" | "failed";

const resultMessages = {
  copied: "Copied",
  failed: "Could not copy. Select the code below and copy it manually.",
} satisfies Record<CopyResult, string>;

interface CopyCodeButtonProps {
  /** The text to copy, which reaches the clipboard unchanged. */
  code: string;
}

/**
 * Copies a sample to the clipboard and reports whether that worked. The parent
 * is a wrapping flex row, where the message drops below on a narrow screen.
 */
export const CopyCodeButton = ({ code }: CopyCodeButtonProps) => {
  const [result, setResult] = useState<CopyResult | null>(null);

  const handleCopy = async () => {
    // Emptying the message first lets a repeated result be announced again.
    setResult(null);

    try {
      // Outside a secure context `navigator.clipboard` is undefined, and the
      // TypeError this throws is reported like a refusal.
      await navigator.clipboard.writeText(code);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };

  return (
    <>
      <output className={styles.message}>
        {result !== null && resultMessages[result]}
      </output>
      <button className={styles.button} onClick={handleCopy} type="button">
        Copy code
      </button>
    </>
  );
};
