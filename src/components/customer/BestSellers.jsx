import ProductShowcase from "./ProductShowcase";

const selectBestSellers = (list) => {
  const best = list.filter((p) => p.bestSeller === true).slice(0, 4);
  return best.length > 0 ? best : list.slice(0, 4);
};

export default function BestSellers() {
  return (
    <ProductShowcase
      title="Bestsellers"
      viewAllTo="/best-sellers"
      viewAllLabel="View All Best Sellers"
      selectProducts={selectBestSellers}
    />
  );
}
