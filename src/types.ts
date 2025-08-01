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

export type AuditOffice = Auditable & {
    id: string;
    officeNameAr: string;
    officeNameEn: string;
    auditorName: string;
    licenseNumber: string;
    licenseDate: string;
    commissionRate: number;
    firmId: string;
    createdBy?: string;
    createdAt?: Timestamp;
    lastModifiedBy?: string;
    lastModifiedAt?: Timestamp;
}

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
    reasonForLeaving?: string; // <-- ADDED THIS LINE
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
    type: 'string' | 'number' | 'date' | 'select';
    options?: string[];
};

export type PaginatedData<T> = {
    docs: T[];
    lastVisible: any;
    hasMore: boolean;
};

export type Rep = Auditable & {
    id: string;
    firmId: string;
    nameAr: string;
    nameEn: string;
    phone: string;
    email: string;
    commission: number;
};

export type Service = Auditable & {
    id: string;
    firmId: string;
    serviceCode: string;
    serviceName: string;
    price: number;
    startDate: string;
    endDate: string;
    terminationReason: string;
};

export type Permissions = { // <-- CHANGED from Auditable & to just an object type
    clients: 'write' | 'read' | 'none';
    users: 'write' | 'read' | 'none';
    reps: 'write' | 'read' | 'none';
    offices: 'write' | 'read' | 'none';
    auditOffices: 'write' | 'read' | 'none';
    tasks: 'write' | 'read' | 'none';
    services: 'write' | 'read' | 'none';
    reports: 'write' | 'read' | 'none';
    roles: 'write' | 'read' | 'none';
    audit_log: 'read' | 'none';
}

export type Role = Auditable & {
    id: string;
    name: string;
    permissions: Permissions;
    firmId: string;
}

export type Task = Auditable & {
    id: string;
    firmId: string;
    title: string;
    clientId: string;
    clientName: string;
    assignedToId: string;
    dueDate: string;
    status: 'Pending' | 'Completed';
    type: 'Arrange Visit' | 'Visit Report' | 'Monthly Report';
    notes?: string;
    visitDate?: string;
    visitNotes?: string;
}