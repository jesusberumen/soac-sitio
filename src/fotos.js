// Las fotos de Unsplash se piden al tamaño en que se muestran; las demás se usan tal cual.
export const medida = (url = '', ancho = 1200) =>
  /^https:\/\/images\.unsplash\.com\//.test(url) ? `${url.split('?')[0]}?w=${ancho}&q=75&fm=jpg&fit=max` : url;
