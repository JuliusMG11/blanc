import { Share, Linking } from 'react-native';

export const shareToWhatsApp = (link: string): void => {
  Linking.openURL(`whatsapp://send?text=Check this out: ${encodeURIComponent(link)}`);
};

export const shareToTelegram = (link: string): void => {
  Linking.openURL(`https://t.me/share/url?url=${encodeURIComponent(link)}`);
};

export const shareToTwitter = (link: string): void => {
  Linking.openURL(`https://twitter.com/intent/tweet?url=${encodeURIComponent(link)}`);
};

export const globalShare = async (link: string): Promise<void> => {
  await Share.share({ message: link, url: link });
};
