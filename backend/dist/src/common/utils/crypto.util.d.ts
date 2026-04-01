export declare function encrypt(text: string): {
    encrypted: string;
    iv: string;
};
export declare function decrypt(encryptedData: string, _ivUnused?: string): string;
