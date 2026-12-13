import { i18n } from '$lib/stores/i18n.svelte';

export interface DocumentItemType {
	id: string;
	tenantId: string;
	categoryId: string | null;
	title: string;
	documentNumber: string | null;
	version: string;
	status: 'draft' | 'under_review' | 'effective' | 'archived';
	accessLevel: 'public' | 'internal' | 'restricted';
	authorDepartment: string;
	approvedBy: string | null;
	effectiveDate: string | Date | null;
	reviewCycleMonths: number;
	fileUrl: string | null;
	fileSize: string | null;
	fileType: string;
	downloadCount: number;
	changelog: string | null;
	tags: string[] | null;
	createdAt: string | Date;
	updatedAt: string | Date;
	categoryName: string | null;
	categoryIcon: string | null;
	categorySlug: string | null;
}

export interface CategoryItem {
	id: string;
	name: string;
	slug?: string;
	description?: string | null;
}

export function getCategoryShortName(name: string | null | undefined): string {
	if (!name) return 'Umum';
	if (name.includes('SOP') || name.includes('Standar Operasional')) return 'SOP';
	if (name.includes('Kebijakan')) return 'Kebijakan TI';
	if (name.includes('Renstra') || name.includes('Strategis')) return 'Renstra TI';
	if (name.includes('Panduan') || name.includes('Manual')) return 'Panduan';
	return name;
}

export function formatDateTime(d: string | Date | null | undefined): string {
	if (!d) return '-';
	return new Date(d).toLocaleDateString(i18n.locale === 'id' ? 'id-ID' : 'en-US', {
		day: 'numeric',
		month: 'short',
		year: 'numeric'
	});
}
