import type { PageServerLoad, Actions } from './$types';
import { error, fail, redirect } from '@sveltejs/kit';
import { certificateService } from '$lib/server/services/certificate.service';
import { moduleService } from '$lib/server/services/module.service';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	const tenantId = locals.tenant?.id || 'tenant-default';
	const isEn = locals.locale === 'en';

	if (!(await moduleService.isModuleInstalled('certificates'))) {
		throw error(
			403,
			isEn
				? 'Certificate Generator plugin is not installed on this system. Please install it from Plugin Settings.'
				: 'Plugin Generator & Verifikasi Sertifikat belum dipasang di sistem ini. Harap pasang terlebih dahulu melalui menu Pengaturan Plugin.'
		);
	}

	if (!(await moduleService.isModuleActive('certificates', tenantId))) {
		throw error(
			403,
			isEn
				? 'Certificate Generator module is currently disabled by System Administrator.'
				: 'Modul Generator & Verifikasi Sertifikat sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}

	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const search = url.searchParams.get('search') || '';
	const status = (url.searchParams.get('status') as any) || 'all';
	const templateId = url.searchParams.get('templateId') || undefined;

	const [stats, certsData, templates] = await Promise.all([
		certificateService.getStats(tenantId),
		certificateService.getCertificates(tenantId, {
			page,
			limit: 12,
			search,
			status,
			templateId
		}),
		certificateService.getTemplates(tenantId)
	]);

	return {
		stats,
		certsData,
		templates,
		filters: {
			page,
			search,
			status,
			templateId
		}
	};
};

export const actions: Actions = {
	issue: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });
		const tenantId = locals.tenant?.id || 'tenant-default';

		const formData = await request.formData();
		const templateId = formData.get('templateId')?.toString();
		const recipientName = formData.get('recipientName')?.toString()?.trim();
		const recipientEmail = formData.get('recipientEmail')?.toString()?.trim();
		const recipientIdentifier = formData.get('recipientIdentifier')?.toString()?.trim();
		const courseOrEventName = formData.get('courseOrEventName')?.toString()?.trim();
		const achievementText = formData.get('achievementText')?.toString()?.trim();
		const issueDate = formData.get('issueDate')?.toString() || new Date().toISOString().slice(0, 10);
		const expiryDate = formData.get('expiryDate')?.toString() || undefined;

		if (!templateId || !recipientName || !courseOrEventName) {
			return fail(400, { error: 'Nama penerima, template, dan nama kegiatan/pelatihan wajib diisi.' });
		}

		try {
			const cert = await certificateService.issueCertificate(
				tenantId,
				{
					templateId,
					recipientName,
					recipientEmail,
					recipientIdentifier,
					courseOrEventName,
					achievementText,
					issueDate,
					expiryDate
				},
				locals.user.id
			);

			return { success: true, certificate: cert, message: `Sertifikat ${cert.certificateNumber} berhasil diterbitkan!` };
		} catch (err: any) {
			console.error('Failed to issue certificate:', err);
			return fail(500, { error: 'Gagal menerbitkan sertifikat.' });
		}
	},

	bulkIssue: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });
		const tenantId = locals.tenant?.id || 'tenant-default';

		const formData = await request.formData();
		const templateId = formData.get('templateId')?.toString();
		const courseOrEventName = formData.get('courseOrEventName')?.toString()?.trim();
		const issueDate = formData.get('issueDate')?.toString() || new Date().toISOString().slice(0, 10);
		const rawRecipients = formData.get('rawRecipients')?.toString()?.trim();

		if (!templateId || !courseOrEventName || !rawRecipients) {
			return fail(400, { error: 'Template, nama kegiatan, dan daftar nama penerima wajib diisi.' });
		}

		try {
			// Parse lines: each line can be "Nama Penerima, [Email], [ID]" or simply "Nama Penerima"
			const lines = rawRecipients.split('\n').map((l) => l.trim()).filter(Boolean);
			const recipients = lines.map((line) => {
				const parts = line.split(',').map((p) => p.trim());
				return {
					recipientName: parts[0],
					recipientEmail: parts[1] || undefined,
					recipientIdentifier: parts[2] || undefined,
					courseOrEventName,
					issueDate
				};
			});

			const result = await certificateService.bulkIssue(
				tenantId,
				templateId,
				recipients,
				locals.user.id
			);

			return { success: true, message: `Berhasil menerbitkan massal ${result.count} sertifikat!` };
		} catch (err: any) {
			console.error('Failed to bulk issue certificates:', err);
			return fail(500, { error: 'Gagal menerbitkan sertifikat massal.' });
		}
	},

	revoke: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });
		const tenantId = locals.tenant?.id || 'tenant-default';

		const formData = await request.formData();
		const id = formData.get('id')?.toString();
		const reason = formData.get('reason')?.toString()?.trim() || 'Dicabut oleh Administrator.';

		if (!id) {
			return fail(400, { error: 'ID sertifikat tidak ditemukan.' });
		}

		try {
			await certificateService.revokeCertificate(tenantId, id, reason, locals.user.id);
			return { success: true, message: 'Sertifikat berhasil dicabut.' };
		} catch (err: any) {
			console.error('Failed to revoke certificate:', err);
			return fail(500, { error: 'Gagal mencabut sertifikat.' });
		}
	},

	createTemplate: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });
		const tenantId = locals.tenant?.id || 'tenant-default';

		const formData = await request.formData();
		const title = formData.get('title')?.toString()?.trim();
		const description = formData.get('description')?.toString()?.trim();
		const issuerName = formData.get('issuerName')?.toString()?.trim();
		const signerName = formData.get('signerName')?.toString()?.trim();
		const signerTitle = formData.get('signerTitle')?.toString()?.trim();
		const signerIdNumber = formData.get('signerIdNumber')?.toString()?.trim() || null;
		const credentialTitle = formData.get('credentialTitle')?.toString()?.trim() || 'Sertifikat Kompetensi & Apresiasi';
		const defaultTemplateText = formData.get('defaultTemplateText')?.toString()?.trim() || null;

		const layout = (formData.get('layout')?.toString() as 'landscape' | 'portrait') || 'landscape';
		const theme = formData.get('theme')?.toString()?.trim() || 'classic_navy';
		const logoUrl = formData.get('logoUrl')?.toString()?.trim() || null;
		const signatureUrl = formData.get('signatureUrl')?.toString()?.trim() || null;
		const stampUrl = formData.get('stampUrl')?.toString()?.trim() || null;

		const enableSecondSigner = formData.get('enableSecondSigner') === 'true' || formData.get('enableSecondSigner') === 'on';
		const secondSignerName = formData.get('secondSignerName')?.toString()?.trim() || null;
		const secondSignerTitle = formData.get('secondSignerTitle')?.toString()?.trim() || null;
		const secondSignerIdNumber = formData.get('secondSignerIdNumber')?.toString()?.trim() || null;
		const secondSignatureUrl = formData.get('secondSignatureUrl')?.toString()?.trim() || null;

		if (!title || !issuerName || !signerName || !signerTitle) {
			return fail(400, { error: 'Judul, institusi penerbit, nama penandatangan, dan jabatan wajib diisi.' });
		}

		try {
			await certificateService.createTemplate(
				tenantId,
				{
					title,
					description: description || null,
					layout,
					theme,
					issuerName,
					logoUrl,
					signerName,
					signerTitle,
					signerIdNumber,
					signatureUrl,
					enableSecondSigner,
					secondSignerName,
					secondSignerTitle,
					secondSignerIdNumber,
					secondSignatureUrl,
					stampUrl,
					credentialTitle,
					defaultTemplateText
				},
				locals.user.id
			);

			return { success: true, message: 'Template sertifikat baru berhasil disimpan!' };
		} catch (err: any) {
			console.error('Failed to create template:', err);
			return fail(500, { error: 'Gagal membuat template baru.' });
		}
	},

	updateTemplate: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });
		const tenantId = locals.tenant?.id || 'tenant-default';

		const formData = await request.formData();
		const id = formData.get('id')?.toString();
		if (!id) return fail(400, { error: 'ID template tidak ditemukan.' });

		const title = formData.get('title')?.toString()?.trim();
		const description = formData.get('description')?.toString()?.trim();
		const issuerName = formData.get('issuerName')?.toString()?.trim();
		const signerName = formData.get('signerName')?.toString()?.trim();
		const signerTitle = formData.get('signerTitle')?.toString()?.trim();
		const signerIdNumber = formData.get('signerIdNumber')?.toString()?.trim() || null;
		const credentialTitle = formData.get('credentialTitle')?.toString()?.trim() || 'Sertifikat Kompetensi & Apresiasi';
		const defaultTemplateText = formData.get('defaultTemplateText')?.toString()?.trim() || null;
		const layout = (formData.get('layout')?.toString() as 'landscape' | 'portrait') || 'landscape';
		const theme = formData.get('theme')?.toString()?.trim() || 'classic_navy';

		const logoUrl = formData.get('logoUrl')?.toString()?.trim() || null;
		const signatureUrl = formData.get('signatureUrl')?.toString()?.trim() || null;
		const stampUrl = formData.get('stampUrl')?.toString()?.trim() || null;

		const enableSecondSigner = formData.get('enableSecondSigner') === 'true' || formData.get('enableSecondSigner') === 'on';
		const secondSignerName = formData.get('secondSignerName')?.toString()?.trim() || null;
		const secondSignerTitle = formData.get('secondSignerTitle')?.toString()?.trim() || null;
		const secondSignerIdNumber = formData.get('secondSignerIdNumber')?.toString()?.trim() || null;
		const secondSignatureUrl = formData.get('secondSignatureUrl')?.toString()?.trim() || null;

		if (!title || !issuerName || !signerName || !signerTitle) {
			return fail(400, { error: 'Judul, institusi penerbit, nama penandatangan, dan jabatan wajib diisi.' });
		}

		try {
			await certificateService.updateTemplate(
				tenantId,
				id,
				{
					title,
					description: description || null,
					layout,
					theme,
					issuerName,
					logoUrl,
					signerName,
					signerTitle,
					signerIdNumber,
					signatureUrl,
					enableSecondSigner,
					secondSignerName,
					secondSignerTitle,
					secondSignerIdNumber,
					secondSignatureUrl,
					stampUrl,
					credentialTitle,
					defaultTemplateText
				},
				locals.user.id
			);

			return { success: true, message: 'Template sertifikat berhasil diperbarui!' };
		} catch (err: any) {
			console.error('Failed to update template:', err);
			return fail(500, { error: 'Gagal memperbarui template.' });
		}
	},

	deleteTemplate: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });
		const tenantId = locals.tenant?.id || 'tenant-default';

		const formData = await request.formData();
		const id = formData.get('id')?.toString();

		if (!id) return fail(400, { error: 'ID template tidak ditemukan.' });

		try {
			await certificateService.deleteTemplate(tenantId, id, locals.user.id);
			return { success: true, message: 'Template sertifikat berhasil dihapus.' };
		} catch (err: any) {
			console.error('Failed to delete template:', err);
			return fail(500, { error: 'Gagal menghapus template.' });
		}
	}
};
