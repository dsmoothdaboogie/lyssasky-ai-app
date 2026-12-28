export interface CreditPhoto { style: string; storagePath: string; room: string }

/** Up to 2 of the style's example photos: the same room type first. */
export function pickReferencePhotos(photos: CreditPhoto[], style: string, room: string, max = 2): string[] {
  const roomType = room.replace(/-/g, ' ');
  const own = photos.filter((p) => p.style === style);
  return [...own.filter((p) => p.room === roomType), ...own.filter((p) => p.room !== roomType)]
    .slice(0, max).map((p) => p.storagePath);
}

/** Added to the image prompt when style photos are sent along with the customer's photo. */
export function referenceNote(n: number): string {
  return `The first image is the customer's room: edit only that image. The ${n} reference image${n === 1 ? '' : 's'} after it show the target style: borrow their mood, materials, colours and kinds of furniture and lighting, but never copy their architecture, layout, windows or camera angle, and never paste objects from them.`;
}
