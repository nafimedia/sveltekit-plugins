import type { Component } from 'svelte';
import type { FormFieldType } from '$lib/server/services/form.service';
import {
	Type,
	TextAlignStart,
	CircleDot,
	SquareCheck,
	ListCollapse,
	Star,
	Mail,
	Hash,
	Calendar,
	Clock
} from '@lucide/svelte';

export interface FieldTypeOption {
	type: FormFieldType;
	label: (locale: string) => string;
	desc: (locale: string) => string;
	icon: Component;
}

export const FIELD_TYPE_OPTIONS: FieldTypeOption[] = [
	{
		type: 'short_text',
		label: (loc) => (loc === 'id' ? 'Teks Singkat' : 'Short Answer'),
		desc: (loc) => (loc === 'id' ? 'Nama, jabatan, dll.' : 'Name, title, etc.'),
		icon: Type
	},
	{
		type: 'paragraph',
		label: (loc) => (loc === 'id' ? 'Paragraf' : 'Paragraph'),
		desc: (loc) => (loc === 'id' ? 'Uraian atau saran panjang' : 'Long text description'),
		icon: TextAlignStart
	},
	{
		type: 'multiple_choice',
		label: (loc) => (loc === 'id' ? 'Pilihan Ganda' : 'Multiple Choice'),
		desc: (loc) => (loc === 'id' ? 'Pilih satu opsi' : 'Select one option'),
		icon: CircleDot
	},
	{
		type: 'checkboxes',
		label: (loc) => (loc === 'id' ? 'Kotak Centang' : 'Checkboxes'),
		desc: (loc) => (loc === 'id' ? 'Pilih satu atau lebih' : 'Select one or more'),
		icon: SquareCheck
	},
	{
		type: 'dropdown',
		label: (loc) => (loc === 'id' ? 'Menu Tarik (Dropdown)' : 'Dropdown'),
		desc: (loc) => (loc === 'id' ? 'Daftar pilihan ringkas' : 'Compact choices list'),
		icon: ListCollapse
	},
	{
		type: 'rating',
		label: (loc) => (loc === 'id' ? 'Skala Penilaian (Rating)' : 'Star Rating'),
		desc: (loc) => (loc === 'id' ? 'Skor bintang' : 'Star rating score'),
		icon: Star
	},
	{
		type: 'email',
		label: () => 'Email',
		desc: (loc) => (loc === 'id' ? 'Validasi format email' : 'Email format validation'),
		icon: Mail
	},
	{
		type: 'number',
		label: (loc) => (loc === 'id' ? 'Angka / Nilai' : 'Number'),
		desc: (loc) => (loc === 'id' ? 'Nominal, kuantitas' : 'Numeric value'),
		icon: Hash
	},
	{
		type: 'date',
		label: (loc) => (loc === 'id' ? 'Tanggal' : 'Date'),
		desc: (loc) => (loc === 'id' ? 'Pemilih tanggal' : 'Date picker'),
		icon: Calendar
	},
	{
		type: 'time',
		label: (loc) => (loc === 'id' ? 'Waktu' : 'Time'),
		desc: (loc) => (loc === 'id' ? 'Pemilih jam & menit' : 'Time picker'),
		icon: Clock
	}
];

export function getFieldIcon(type: FormFieldType): Component {
	const match = FIELD_TYPE_OPTIONS.find((f) => f.type === type);
	return match?.icon || Type;
}

export function generateFieldId(): string {
	return 'fld_' + Math.random().toString(36).substring(2, 9);
}
