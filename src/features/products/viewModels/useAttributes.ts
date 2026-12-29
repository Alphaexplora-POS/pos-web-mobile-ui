import { useQuery } from '@tanstack/react-query';
import { notifySuccess } from '../../../shared/utils/notify';
import type { Attribute, AttributeInput } from '../models/attributeTypes';
import { ATTRIBUTES_KEY, createAttributeList, deleteAttributeList, fetchAttributeLists, updateAttributeList } from '../models/attributesApi';

/** The attribute lists of the business. */
export const useAttributes = () => {
  const query = useQuery({ queryKey: [ATTRIBUTES_KEY], queryFn: fetchAttributeLists });
  return {
    attributes: query.data ?? [],
    loading: query.isPending,
    error: query.isError && !query.data ? query.error.message : null,
    retry: () => void query.refetch(),
    save: async (attribute: Attribute | null, input: AttributeInput) => {
      if (attribute) await updateAttributeList(attribute.id, input);
      else await createAttributeList(input);
      notifySuccess(attribute ? 'Attribute updated' : 'Attribute added');
    },
    setActive: async (attribute: Attribute, isActive: boolean) => {
      await updateAttributeList(attribute.id, { isActive });
      notifySuccess(isActive ? 'Attribute shown again' : 'Attribute hidden');
    },
    remove: async (attribute: Attribute) => {
      await deleteAttributeList(attribute.id);
      notifySuccess('Attribute deleted');
    },
  };
};
