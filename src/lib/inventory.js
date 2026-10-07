export const SIZES = ['1', '2', '3', '4']
export const ONE_SIZE = 'misc';

export function totalStock(product) {
    return Object.values(product.sizes ?? {}).reduce((sum, n) => sum + n, 0);
}

export function inStock(product) {
    if (product.sizes) return totalStock(product) > 0;
    return (product.stock ?? 0) > 0;
}

export function hasSizes(product) {
    return !!product.sizes && !(ONE_SIZE in product.sizes);
}

export function sizeStock(product, size) {
    return product?.sizes?.[size] ?? 0;
}

export function productSizes(product) {
    if (!product.sizes) return [];
    return SIZES.filter(sz => sz in product.sizes);
}