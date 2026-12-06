"use client";

import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, ArrowUpDown, RefreshCw } from "lucide-react";
import { getCategories, getProducts, getProductImage, getStartingVariant, formatMoney } from "@/lib/api";

async function fetchShopData(params = {}) {
  const productResult = await getProducts(params);
  let categories = [];

  try {
    categories = await getCategories();
  } catch {
    categories = [];
  }

  return { products: productResult.products, categories, pagination: productResult.pagination };
}

function ShopContent() {
  const searchParams = useSearchParams();
  const categoryFromUrl = searchParams.get("category")?.toLowerCase() || "all";
  const [products, setProducts] = useState([]);\n  const [pagination, setPagination] = useState(null);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const activeCategory = selectedCategory ?? categoryFromUrl;
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadShop = useCallback(async (page = 1, append = false) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchShopData({ page, limit: 12 });
      setProducts((current) => append ? [...current, ...data.products] : data.products);
      setCategories(data.categories);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "We could not load the collection. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadShop(1, false));
  }, [loadShop]);
