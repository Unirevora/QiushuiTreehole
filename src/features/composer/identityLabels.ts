export const IDENTITY_LABELS = [
    { id: 1, label: '二级单位' },
    { id: 2, label: '性别' },
    { id: 3, label: '类别' },
];

export const IDENTITY_LABEL_IDS = IDENTITY_LABELS.map((item) => item.id);

export function sanitizeIdentityTypes(types: number[]) {
    return IDENTITY_LABEL_IDS.filter((id) => types.includes(id));
}
