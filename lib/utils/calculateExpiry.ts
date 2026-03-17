export const calculateExpiryDate = (createdAt: string): Date => {
  const created = new Date(createdAt);
  return new Date(created.getTime() + 24 * 60 * 60 * 1000);
};

export const isExpired = (expiresAt: string): boolean =>
  new Date(expiresAt) < new Date();

export const getTimeRemaining = (expiresAt: string): string => {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
};
