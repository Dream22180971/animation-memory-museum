import seriesData from "@/data/series.json";

export type SeriesThemeSong = {
  kind: string;
  name: string;
  artist?: string;
};

export type SeriesWork = {
  id: string;
  title: string;
  subtitle: string;
  year: number;
  themeSong: SeriesThemeSong;
  synopsis: string;
};

export type SeriesGroup = {
  id: string;
  label: string;
  description: string;
  works: SeriesWork[];
};

export type SeriesSource = {
  label: string;
  url: string;
};

export type SeriesRecord = {
  id: string;
  name: string;
  englishName: string;
  archiveSlug: string;
  summary: string;
  coverage: string;
  sources: SeriesSource[];
  groups: SeriesGroup[];
};

export const seriesList = seriesData.series as SeriesRecord[];

export const countSeriesWorks = (series: SeriesRecord) =>
  series.groups.reduce((total, group) => total + group.works.length, 0);

export const getSeriesByArchiveSlug = (slug: string) =>
  seriesList.find((series) => series.archiveSlug === slug);
