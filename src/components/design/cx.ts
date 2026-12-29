/** The design's class names, with the prefix that keeps them apart from the older pages' classes. */
export const cx = (v: string) => v.split(' ').filter(Boolean).map(c => 'r-' + c).join(' ');
