import { useRef, useState } from 'react';
import { decodeCsv } from '../../../shared/utils/csv';
import { downloadTextFile } from '../../../shared/utils/downloadFile';
import { notifySuccess } from '../../../shared/utils/notify';
import { bulkTemplate, readBulkFile, type BulkFile, type BulkResult } from '../models/bulkProducts';
import type { Attribute } from '../models/attributeTypes';
import { ATTRIBUTES_KEY } from '../models/attributesApi';
import { queryClient } from '../../../shared/models/queryClient';
import { useAttributes } from './useAttributes';
import { bulkAddProducts } from '../models/productsApi';

const MAX_FILE_MB = 5;

/** Choose a file, check it without saving, then save all of it. */
export const useBulkAdd = (onlyBranchId?: string) => {
  const { attributes, loading: loadingAttributes } = useAttributes();
  const active = attributes.filter((a) => a.isActive);
  // the columns of the template; first the ones that products already use
  const [columnIds, setColumnIds] = useState<string[] | null>(null);
  const inTemplate = active.filter((a) => (columnIds ? columnIds.includes(a.id) : a.productCount > 0));
  const [file, setFile] = useState<(BulkFile & { name: string }) | null>(null);
  const [chosenBranchId, setBranchId] = useState('');
  const branchId = onlyBranchId ?? chosenBranchId;
  const [checked, setChecked] = useState<BulkResult | null>(null);
  const [busy, setBusy] = useState<'reading' | 'checking' | 'saving' | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  // the answer of an older file or branch is ignored
  const turn = useRef(0);

  const needsBranch = (rows: BulkFile['rows']) => rows.some((r) => (r.openingStock ?? 0) > 0);

  const check = async (rows: BulkFile['rows'], branch: string) => {
    const mine = (turn.current += 1);
    setChecked(null);
    setFailed(null);
    if (needsBranch(rows) && !branch) return;
    setBusy('checking');
    try {
      const result = await bulkAddProducts(rows, branch || undefined, true);
      if (mine === turn.current) setChecked(result);
    } catch (err) {
      if (mine === turn.current) setFailed(err instanceof TypeError ? 'No connection to the server.' : (err as Error).message);
    } finally {
      if (mine === turn.current) setBusy(null);
    }
  };

  const chooseFile = async (chosen: File) => {
    turn.current += 1;
    setChecked(null);
    setFile(null);
    setFailed(null);
    if (/\.xlsx?$/i.test(chosen.name)) return setFailed('This is an Excel file. In Excel choose Save As, then "CSV UTF-8 (Comma delimited)".');
    if (chosen.size > MAX_FILE_MB * 1024 * 1024) return setFailed(`This file is too big. The limit is ${MAX_FILE_MB} MB.`);
    setBusy('reading');
    let read: BulkFile;
    try {
      read = readBulkFile(decodeCsv(await chosen.arrayBuffer()), attributes);
    } catch {
      return setFailed('The file could not be read. Save it again as CSV.');
    } finally {
      setBusy(null);
    }
    setFile({ ...read, name: chosen.name });
    if (read.errors.length === 0) await check(read.rows, branchId);
  };

  /** True when everything is saved. */
  const save = async (): Promise<boolean> => {
    if (!file || !checked || busy) return false;
    setBusy('saving');
    setFailed(null);
    try {
      const result = await bulkAddProducts(file.rows, branchId || undefined, false);
      setChecked(result); // someone may have used a SKU since the check
      if (result.saved) void queryClient.invalidateQueries({ queryKey: [ATTRIBUTES_KEY] }); // it may have new values
      if (result.saved) notifySuccess(`Added ${result.products} product${result.products === 1 ? '' : 's'} with ${result.variants} SKU${result.variants === 1 ? '' : 's'}`);
      return result.saved;
    } catch (err) {
      setFailed(err instanceof TypeError ? 'The answer of the server got lost. Look in the product list before you try again.' : (err as Error).message);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const errors = file?.errors.length ? file.errors : checked?.errors ?? [];
  return {
    file, branchId, busy, failed, errors, checked, attributes, active, inTemplate, loadingAttributes,
    toggleColumn: (attribute: Attribute) => {
      const ids = inTemplate.map((a) => a.id);
      setColumnIds(ids.includes(attribute.id) ? ids.filter((id) => id !== attribute.id) : [...ids, attribute.id]);
    },
    needsBranch: Boolean(file && needsBranch(file.rows)),
    ready: Boolean(checked && errors.length === 0 && !checked.saved),
    chooseFile,
    chooseBranch: (id: string) => {
      setBranchId(id);
      if (file && file.errors.length === 0) void check(file.rows, id);
    },
    checkAgain: () => file && void check(file.rows, branchId),
    save,
    downloadTemplate: (is: { owner: boolean; pharmacy: boolean }) => downloadTextFile(bulkTemplate(is, inTemplate), 'steward-products-template.csv'),
  };
};
