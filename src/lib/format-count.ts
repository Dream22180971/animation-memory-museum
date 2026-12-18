const integerFormatter = new Intl.NumberFormat("zh-CN");

export const formatCount = (value: number) => {
  if (value >= 10000) {
    const wan = (value / 10000).toFixed(1).replace(/\.0$/, "");
    return `${wan} 万`;
  }
  return integerFormatter.format(value);
};
