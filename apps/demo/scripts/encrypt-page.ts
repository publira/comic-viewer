import { createCipheriv, createHash } from "node:crypto";

/** The key the decrypting plugin of both demos holds. */
export const encryptionKey = Buffer.from([
  45, 128, 94, 16, 201, 73, 5, 164, 220, 39, 177, 8, 93, 251, 14, 66, 57, 186,
  109, 34, 240, 12, 154, 80, 28, 198, 71, 115, 9, 166, 42, 203,
]);

export const INITIALIZATION_VECTOR_LENGTH = 12;

/**
 * Encrypts a page the way the decrypting plugin expects it: the initialization
 * vector, the ciphertext, and the authentication tag AES-GCM ends it with.
 *
 * The vector is taken from a hash of the page, so that the same page always
 * gives the same file, and two pages never share one. An application should
 * draw a random vector instead, which does not tell that two files are alike.
 */
export const encryptPage = (page: Buffer): Buffer => {
  const initializationVector = createHash("sha256")
    .update(page)
    .digest()
    .subarray(0, INITIALIZATION_VECTOR_LENGTH);

  const cipher = createCipheriv(
    "aes-256-gcm",
    encryptionKey,
    initializationVector
  );

  return Buffer.concat([
    initializationVector,
    cipher.update(page),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
};
