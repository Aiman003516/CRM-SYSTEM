// src/types.ts
import type { Timestamp } from 'firebase/firestore';

export type Auditable = {
    createdBy?: string;
    createdAt?: Timestamp;
    lastModifiedBy?: string;
    lastModifiedAt?: Timestamp;
};

export type Client = Auditable & {
    id: string;
    firmId: string;
    clientCode: string;
    nameAr: string;
    nameEn: string;
    city: string;
    officeId: string;
    assignedEmployeeIds: string[];
};

export type Office = Auditable & {
    id: string;
    firmId: string;
    nameAr: string;
    nameEn: string;
    addressAr?: string;
    addressEn?: string;
    email?: string;
    contactNumbers?: string[];
    logoUrl?: string;
    logoPath?: string;
};

export type CrmUser = Auditable & {
    id: string;
    firmId: string;
    nameAr: string;
    nameEn: string;
    status: 'Active' | 'Inactive' | 'Pending';
    roleId: string;
    jobTitle?: string;
    startDate?: string;
    endDate?: string;
    reasonForLeaving?: string;
};

export type FilterOperator = '==' | '!=' | '>' | '<' | '>=' | '<=' | 'array-contains';
export type FilterRule = {
    id: number;
    field: string;
    operator: FilterOperator;
    value: string;
};

export type FieldOption = {
    value: string;
    label: string;
    type: 'string' | 'number' | 'date';
};

export type PaginatedData<T> = {
    docs: T[];
    lastVisible: any;
    hasMore: boolean;
};