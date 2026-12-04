export const normalise = (val) => 
    String(val ?? '')
        .normalize('NFKD')
        .toLowerCase()
        .replace(/[^\p{L}]/gu, '');