export function isSameWallpaper(url1, url2) {
    if (!url1 || !url2) return false;
    if (url1 === url2) return true;
    const clean1 = String(url1).replace('url(', '').replace(')', '').replace(/"/g, '').replace(/'/g, '').split('?')[0].split('#')[0].trim();
    const clean2 = String(url2).replace('url(', '').replace(')', '').replace(/"/g, '').replace(/'/g, '').split('?')[0].split('#')[0].trim();
    if (clean1 === clean2) return true;
    const id1 = clean1.match(new RegExp('wallhaven-([a-z0-9]+)', 'i'))?.[1] || clean1.match(new RegExp('/([a-z0-9]{6})\\.[a-z]+$', 'i'))?.[1];
    const id2 = clean2.match(new RegExp('wallhaven-([a-z0-9]+)', 'i'))?.[1] || clean2.match(new RegExp('/([a-z0-9]{6})\\.[a-z]+$', 'i'))?.[1];
    if (id1 && id2 && id1.toLowerCase() === id2.toLowerCase()) return true;
    const file1 = clean1.split('/').pop().toLowerCase();
    const file2 = clean2.split('/').pop().toLowerCase();
    return file1.length > 3 && file1 === file2;
}
