import type { BirthData } from '@/engine/types';
import { pad2 } from '@/engine/util';
import { formatOffset } from './timezone';

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

export const formatDateLong = (b: BirthData) => `${b.date.d} ${MONTHS[b.date.m - 1]} ${b.date.y}`;
export const formatDateShort = (b: BirthData) => `${pad2(b.date.d)}.${pad2(b.date.m)}.${b.date.y}`;
export const formatTime = (b: BirthData) => (b.time ? `${pad2(b.time.h)}:${pad2(b.time.min)}` : 'время неизвестно');
export const formatBirthLine = (b: BirthData) =>
  `${formatDateLong(b)}, ${formatTime(b)} · ${b.place.name} (${formatOffset(b.place.utcOffset)})`;
export const fullName = (b: BirthData) => [b.lastName, b.firstName, b.middleName].filter(Boolean).join(' ');
