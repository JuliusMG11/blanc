export const shortenUrl = async (url: string): Promise<string> => {
  try {
    const res = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`);
    if (!res.ok) return url;
    return await res.text();
  } catch {
    return url;
  }
};
