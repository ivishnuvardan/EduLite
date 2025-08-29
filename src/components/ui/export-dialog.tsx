'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ExportOptions, ExportData, ExportManager } from '@/lib/export-utils';
import { 
  Download, 
  FileText, 
  FileSpreadsheet, 
  FileJson, 
  File,
  Calendar,
  Filter,
  Settings
} from 'lucide-react';

interface ExportDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  description?: string;
  data?: ExportData;
  onExport?: (options: ExportOptions) => Promise<void>;
  dataFetcher?: (offset: number, limit: number) => Promise<any[]>;
  totalRecords?: number;
  availableColumns?: string[];
  children?: React.ReactNode;
}

const formatIcons = {
  csv: FileText,
  excel: FileSpreadsheet,
  json: FileJson,
  pdf: File,
};

const formatLabels = {
  csv: 'CSV',
  excel: 'Excel',
  json: 'JSON',
  pdf: 'PDF',
};

export function ExportDialog({
  open,
  onOpenChange,
  title = "Export Data",
  description = "Choose your export format and customize the output.",
  data,
  onExport,
  dataFetcher,
  totalRecords = 0,
  availableColumns = [],
  children,
}: ExportDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const actualOpen = open !== undefined ? open : isOpen;
  const actualOnOpenChange = onOpenChange || setIsOpen;
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [options, setOptions] = useState<ExportOptions>({
    format: 'csv',
    filename: 'export',
    includeHeaders: true,
    columns: availableColumns,
  });

  const handleExport = async () => {
    setIsExporting(true);
    setExportProgress(0);

    try {
      if (onExport) {
        await onExport(options);
      } else if (dataFetcher && totalRecords > 0) {
        const exportManager = new ExportManager((progress) => {
          setExportProgress(progress);
        });
        
        await exportManager.exportLargeDataset(
          dataFetcher,
          totalRecords,
          options
        );
      }
      
      setIsOpen(false);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const updateOptions = (key: keyof ExportOptions, value: any) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  };

  const toggleColumn = (column: string) => {
    const currentColumns = options.columns || [];
    const newColumns = currentColumns.includes(column)
      ? currentColumns.filter(col => col !== column)
      : [...currentColumns, column];
    
    updateOptions('columns', newColumns);
  };

  return (
    <Dialog open={actualOpen} onOpenChange={actualOnOpenChange}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        )}
      </DialogTrigger>
      
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Format Selection */}
          <div className="space-y-2">
            <Label>Export Format</Label>
            <Select
              value={options.format}
              onValueChange={(value: any) => updateOptions('format', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(formatLabels).map(([format, label]) => {
                  const Icon = formatIcons[format as keyof typeof formatIcons];
                  return (
                    <SelectItem key={format} value={format}>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        {label}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Filename */}
          <div className="space-y-2">
            <Label htmlFor="filename">Filename</Label>
            <Input
              id="filename"
              value={options.filename}
              onChange={(e) => updateOptions('filename', e.target.value)}
              placeholder="export"
            />
          </div>

          {/* Options */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Options
            </Label>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="headers"
                checked={options.includeHeaders}
                onCheckedChange={(checked) => updateOptions('includeHeaders', checked)}
              />
              <Label htmlFor="headers" className="text-sm">
                Include headers
              </Label>
            </div>
          </div>

          {/* Column Selection */}
          {availableColumns.length > 0 && (
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Columns to Export
              </Label>
              <div className="max-h-32 overflow-y-auto space-y-1 border rounded-md p-2">
                {availableColumns.map((column) => (
                  <div key={column} className="flex items-center space-x-2">
                    <Checkbox
                      id={column}
                      checked={options.columns?.includes(column) ?? true}
                      onCheckedChange={() => toggleColumn(column)}
                    />
                    <Label htmlFor={column} className="text-sm">
                      {column}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Export Info */}
          {totalRecords > 0 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Total records:</span>
              <Badge variant="secondary">{totalRecords.toLocaleString()}</Badge>
            </div>
          )}

          {/* Progress */}
          {isExporting && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Exporting...</span>
                <span>{Math.round(exportProgress)}%</span>
              </div>
              <Progress value={exportProgress} />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
            disabled={isExporting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleExport}
            disabled={isExporting}
          >
            {isExporting ? 'Exporting...' : 'Export'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}