import { format } from 'date-fns';

// Types for export functionality
export interface ExportOptions {
  format: 'csv' | 'excel' | 'pdf' | 'json';
  filename?: string;
  includeHeaders?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
  filters?: Record<string, any>;
  columns?: string[];
}

export interface ExportData {
  headers: string[];
  rows: any[][];
  metadata?: {
    title?: string;
    description?: string;
    generatedAt: Date;
    totalRecords: number;
  };
}

// CSV Export
export function exportToCSV(data: ExportData, options: ExportOptions = { format: 'csv' }) {
  const { headers, rows, metadata } = data;
  const { filename = 'export', includeHeaders = true } = options;

  let csvContent = '';

  // Add metadata as comments if available
  if (metadata) {
    csvContent += `# ${metadata.title || 'Export'}\n`;
    csvContent += `# Generated: ${format(metadata.generatedAt, 'yyyy-MM-dd HH:mm:ss')}\n`;
    csvContent += `# Total Records: ${metadata.totalRecords}\n`;
    csvContent += '\n';
  }

  // Add headers
  if (includeHeaders) {
    csvContent += headers.map(header => `"${header}"`).join(',') + '\n';
  }

  // Add rows
  rows.forEach(row => {
    const csvRow = row.map(cell => {
      if (cell === null || cell === undefined) return '';
      
      // Handle dates
      if (cell instanceof Date) {
        return `"${format(cell, 'yyyy-MM-dd HH:mm:ss')}"`;
      }
      
      // Handle strings with quotes or commas
      const stringValue = String(cell);
      if (stringValue.includes('"') || stringValue.includes(',') || stringValue.includes('\n')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      
      return `"${stringValue}"`;
    }).join(',');
    
    csvContent += csvRow + '\n';
  });

  return downloadFile(csvContent, `${filename}.csv`, 'text/csv');
}

// JSON Export
export function exportToJSON(data: ExportData, options: ExportOptions = { format: 'json' }) {
  const { headers, rows, metadata } = data;
  const { filename = 'export' } = options;

  const jsonData = {
    metadata,
    data: rows.map(row => {
      const obj: Record<string, any> = {};
      headers.forEach((header, index) => {
        obj[header] = row[index];
      });
      return obj;
    })
  };

  const jsonContent = JSON.stringify(jsonData, null, 2);
  return downloadFile(jsonContent, `${filename}.json`, 'application/json');
}

// Excel Export (using a simple XML format)
export function exportToExcel(data: ExportData, options: ExportOptions = { format: 'excel' }) {
  const { headers, rows, metadata: _metadata } = data;
  const { filename = 'export' } = options;

  // Simple Excel XML format
  let xmlContent = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Worksheet ss:Name="Export">
  <Table>`;

  // Add headers
  xmlContent += '<Row>';
  headers.forEach(header => {
    xmlContent += `<Cell><Data ss:Type="String">${escapeXml(header)}</Data></Cell>`;
  });
  xmlContent += '</Row>';

  // Add rows
  rows.forEach(row => {
    xmlContent += '<Row>';
    row.forEach(cell => {
      const cellValue = cell === null || cell === undefined ? '' : String(cell);
      const cellType = typeof cell === 'number' ? 'Number' : 'String';
      xmlContent += `<Cell><Data ss:Type="${cellType}">${escapeXml(cellValue)}</Data></Cell>`;
    });
    xmlContent += '</Row>';
  });

  xmlContent += `
  </Table>
 </Worksheet>
</Workbook>`;

  return downloadFile(xmlContent, `${filename}.xls`, 'application/vnd.ms-excel');
}

// PDF Export (basic implementation)
export async function exportToPDF(data: ExportData, options: ExportOptions = { format: 'pdf' }) {
  const { headers, rows, metadata } = data;
  const { filename = 'export' } = options;

  // Create a simple HTML table for PDF conversion
  let htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${metadata?.title || 'Export'}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; }
    .header { margin-bottom: 20px; }
    .metadata { color: #666; font-size: 12px; margin-bottom: 10px; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background-color: #f2f2f2; font-weight: bold; }
    tr:nth-child(even) { background-color: #f9f9f9; }
  </style>
</head>
<body>`;

  if (metadata) {
    htmlContent += `
  <div class="header">
    <h1>${metadata.title || 'Export'}</h1>
    <div class="metadata">Generated: ${format(metadata.generatedAt, 'yyyy-MM-dd HH:mm:ss')}</div>
    <div class="metadata">Total Records: ${metadata.totalRecords}</div>
  </div>`;
  }

  htmlContent += '<table><thead><tr>';
  headers.forEach(header => {
    htmlContent += `<th>${escapeHtml(header)}</th>`;
  });
  htmlContent += '</tr></thead><tbody>';

  rows.forEach(row => {
    htmlContent += '<tr>';
    row.forEach(cell => {
      const cellValue = cell === null || cell === undefined ? '' : String(cell);
      htmlContent += `<td>${escapeHtml(cellValue)}</td>`;
    });
    htmlContent += '</tr>';
  });

  htmlContent += '</tbody></table></body></html>';

  // For now, we'll download as HTML. In a real implementation,
  // you'd use a library like jsPDF or Puppeteer to convert to PDF
  return downloadFile(htmlContent, `${filename}.html`, 'text/html');
}

// Utility functions
function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up
  setTimeout(() => URL.revokeObjectURL(url), 100);
  
  return true;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Advanced export with progress tracking
export class ExportManager {
  private onProgress?: (progress: number) => void;

  constructor(onProgress?: (progress: number) => void) {
    this.onProgress = onProgress;
  }

  async exportLargeDataset(
    dataFetcher: (offset: number, limit: number) => Promise<any[]>,
    totalRecords: number,
    options: ExportOptions
  ) {
    const batchSize = 1000;
    const batches = Math.ceil(totalRecords / batchSize);
    let allRows: any[][] = [];
    let headers: string[] = [];

    for (let i = 0; i < batches; i++) {
      const offset = i * batchSize;
      const batch = await dataFetcher(offset, batchSize);
      
      if (i === 0 && batch.length > 0) {
        // Extract headers from first batch
        headers = Object.keys(batch[0]);
      }

      // Convert objects to arrays
      const batchRows = batch.map(item => 
        headers.map(header => item[header])
      );
      
      allRows = allRows.concat(batchRows);
      
      // Report progress
      const progress = ((i + 1) / batches) * 100;
      this.onProgress?.(progress);
    }

    const exportData: ExportData = {
      headers,
      rows: allRows,
      metadata: {
        title: options.filename || 'Large Dataset Export',
        generatedAt: new Date(),
        totalRecords: allRows.length,
      }
    };

    // Export based on format
    switch (options.format) {
      case 'csv':
        return exportToCSV(exportData, options);
      case 'json':
        return exportToJSON(exportData, options);
      case 'excel':
        return exportToExcel(exportData, options);
      case 'pdf':
        return exportToPDF(exportData, options);
      default:
        throw new Error(`Unsupported export format: ${options.format}`);
    }
  }
}