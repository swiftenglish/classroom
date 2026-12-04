/** Pure presenter state transitions; shared by the existing classic-script application. */
type TVMode = 'live' | 'frozen' | 'blank' | 'standby';
function nextTVMode(current: TVMode, requested: string, toggle = false): TVMode {
    if (!['live', 'frozen', 'blank', 'standby'].includes(requested)) return current;
    return toggle && current === requested ? 'live' : requested as TVMode;
}
function validPresenterPage(i: number, count: number): boolean {
    return Number.isInteger(i) && i >= 0 && i < count;
}
function nextPresenterPage(i: number, count: number): number {
    return Math.max(0, Math.min(Math.max(0, count - 1), i + 1));
}
