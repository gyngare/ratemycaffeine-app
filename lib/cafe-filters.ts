/** URL keys for the cafes filter sheet. Shared by the server page and the client sheet. */
export const FILTER_KEYS = ["open", "wifi", "plugs", "quiet"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
