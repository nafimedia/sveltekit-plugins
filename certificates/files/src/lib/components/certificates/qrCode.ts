import QRCode from 'qrcode';

/**
 * Generates an SVG string of a QR Code for a given verification URL or payload
 */
export async function generateQrCodeSvg(text: string): Promise<string> {
	try {
		return await QRCode.toString(text, {
			type: 'svg',
			margin: 1,
			color: {
				dark: '#0f172a', // slate-900
				light: '#ffffff00' // transparent background
			},
			errorCorrectionLevel: 'M'
		});
	} catch (err) {
		console.error('Failed to generate QR code SVG:', err);
		return '';
	}
}
