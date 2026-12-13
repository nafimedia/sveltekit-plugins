import type { PageServerLoad } from './$types';
import { certificateService } from '$lib/server/services/certificate.service';

export const load: PageServerLoad = async ({ params }) => {
	const code = params.code;
	const record = await certificateService.verifyPublic(code);

	if (!record || !record.certificate || !record.template) {
		return {
			found: false as const,
			code,
			certificate: null,
			template: null
		};
	}

	const { recipientEmail: _omitEmail, ...safeCertificate } = record.certificate as Record<string, any>;
	void _omitEmail;

	return {
		found: true as const,
		code,
		certificate: safeCertificate as typeof record.certificate,
		template: record.template
	};
};
