"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { AppPage } from "@/components/layout/AppPage";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/ta-button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SearchIcon } from "@/icons";
import {
  formatRupiah,
  getAdminInventoryStock,
  getAdminInventoryVariants,
  getMe,
} from "@/lib/api";
import { copy } from "@/lib/copy";
import { filterByQuery } from "@/lib/filterByQuery";
import { variantTypeLabel } from "@/lib/variantTypeLabel";
import type { ProductVariant, StockLevel } from "@/lib/types";
import { useAsyncMount } from "@/lib/useAsyncMount";

const v = copy.variantsPage;

function stockTotalForVariant(
  stock: StockLevel[],
  variantId: string,
): number {
  return stock
    .filter((s) => s.variantId === variantId)
    .reduce((sum, s) => sum + s.qty, 0);
}

function AdminVarianListContent() {
  const flash = useFlash();
  const router = useRouter();
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [stock, setStock] = useState<StockLevel[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const me = await getMe();
    if (me.role !== "admin") {
      router.replace("/");
      return;
    }
    const [vars, st] = await Promise.all([
      getAdminInventoryVariants(),
      getAdminInventoryStock(),
    ]);
    setVariants(vars);
    setStock(st);
  }, [router]);

  useAsyncMount(async (isActive) => {
    setLoading(true);
    try {
      await load();
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    } finally {
      if (isActive()) setLoading(false);
    }
  }, [load, flash]);

  const filtered = useMemo(
    () =>
      filterByQuery(variants, search, (row) => [
        row.name,
        row.provider,
        variantTypeLabel(row.variantType),
      ]),
    [variants, search],
  );

  return (
    <AppPage width="wide">
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <Link
          href="/admin/stok-voucher"
          className="text-gray-500 hover:text-brand-500 dark:text-gray-400"
        >
          ← {v.backToStok}
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pt-4 pb-3 sm:px-6 dark:border-gray-800 dark:bg-white/3">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-800 dark:text-white/90">
              {v.listTitle}
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {v.listSubtitle}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <InputGroup className="h-10 w-full sm:w-64">
              <InputGroupAddon align="inline-start">
                <SearchIcon className="size-5 text-gray-400" />
              </InputGroupAddon>
              <InputGroupInput
                type="search"
                placeholder={v.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label={v.searchPlaceholder}
              />
            </InputGroup>
            <Button
              type="button"
              className="shrink-0"
              onClick={() => router.push("/admin/stok-voucher/varian/tambah")}
            >
              {v.addButton}
            </Button>
          </div>
        </div>

        <div className="-mx-4 overflow-x-auto sm:-mx-6">
          <Table>
            <TableHeader className="border-y border-gray-100 dark:border-gray-800">
              <TableRow>
                <TableCell
                  isHeader
                  className="py-3 ps-4 text-start text-xs font-medium text-gray-500 sm:ps-6 dark:text-gray-400"
                >
                  {v.colProduct}
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  {v.colCategory}
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  {v.colBrand}
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  {v.colPrice}
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 pe-4 text-start text-xs font-medium text-gray-500 sm:pe-6 dark:text-gray-400"
                >
                  {v.colStock}
                </TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                  >
                    {loading ? v.loading : v.empty}
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="py-3 ps-4 sm:ps-6">
                    <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                      {row.name}
                    </span>
                  </TableCell>
                  <TableCell className="py-3 text-sm text-gray-600 dark:text-gray-300">
                    {variantTypeLabel(row.variantType)}
                  </TableCell>
                  <TableCell className="py-3 text-sm text-gray-600 dark:text-gray-300">
                    {row.provider || "—"}
                  </TableCell>
                  <TableCell className="py-3 text-sm text-gray-800 dark:text-white/90">
                    <div className="flex flex-col gap-0.5">
                      <span>HPP {formatRupiah(row.costPrice)}</span>
                      {row.defaultSellPrice &&
                        Number(row.defaultSellPrice) > 0 && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          Jual {formatRupiah(row.defaultSellPrice)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="py-3 pe-4 text-sm font-medium text-gray-800 sm:pe-6 dark:text-white/90">
                    {stockTotalForVariant(stock, row.id)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </AppPage>
  );
}

export default function AdminVarianListPage() {
  return (
    <AuthGate>
      <AdminVarianListContent />
    </AuthGate>
  );
}