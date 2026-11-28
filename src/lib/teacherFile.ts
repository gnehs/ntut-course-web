// The crawler names each teacher file by its encoded name, since Big5 leaves ?
// in some names and artifact uploads reject ? and *. The URL encodes that
// file name once more so the %XX in it reach the server as written.
export function teacherFilePath(name: string) {
	const fileName = encodeURIComponent(name).replace(
		/[!'()*]/g,
		(char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
	);
	return `/analytics/teacher/${encodeURIComponent(fileName)}.json`;
}
