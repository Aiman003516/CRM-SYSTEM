// src/utils/queryBuilder.ts
import type { DroppedField } from '../components/reports/ConfigurationShelves';

/**
 * Translates the state of the editor shelves into a JSON object
 * that the backend Cloud Function can execute.
 * @param rowFields - Fields dropped on the "Rows" shelf.
 * @param valueFields - Fields dropped on the "Values" shelf.
 * @returns An executable report definition object.
 */
export const buildDefinitionFromShelves = (
    rowFields: DroppedField[],
    valueFields: DroppedField[]
) => {
    // Determine the primary data source. For now, we'll assume all fields
    // come from the same source as the first field dropped.
    const allFields = [...rowFields, ...valueFields];
    if (allFields.length === 0) {
        return null;
    }
    const dataSource = allFields[0].source;

    // Build the 'groupBy' part of the query from the row fields
    const groupBy = rowFields.map(field => field.id);

    // Build the 'columns' part of the query from both row and value fields
    const columns = [
        ...rowFields.map(field => ({
            header: field.name,
            sourceField: field.id,
        })),
        ...valueFields.map(field => ({
            // For now, we default all value calculations to SUM
            header: `Total ${field.name}`,
            calculation: { function: 'SUM', field: field.id },
        })),
    ];
    
    // Generate a simple, descriptive title
    const valueNames = valueFields.map(f => f.name).join(', ');
    const rowNames = rowFields.map(f => f.name).join(', ');
    const reportTitle = `${valueNames} by ${rowNames}`;

    // Assemble the final definition object
    const executableDefinition = {
        reportTitle: reportTitle,
        queryUsed: `Summarized ${valueNames} grouped by ${rowNames}`,
        definition: {
            dataSource: dataSource,
            filters: [], // Filters will be implemented in a future step
            groupBy: groupBy,
            columns: columns,
        },
    };

    return executableDefinition;
};