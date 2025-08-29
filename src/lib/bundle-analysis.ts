/**
 * Bundle Analysis Utilities
 * Provides runtime bundle analysis and optimization insights
 */

export interface BundleInfo {
  totalSize: number;
  gzippedSize: number;
  chunks: ChunkInfo[];
  dependencies: DependencyInfo[];
}

export interface ChunkInfo {
  name: string;
  size: number;
  modules: string[];
}

export interface DependencyInfo {
  name: string;
  size: number;
  version: string;
  treeshakeable: boolean;
}

/**
 * Analyze current bundle performance
 */
export function analyzeBundlePerformance(): Promise<BundleInfo> {
  return new Promise((resolve) => {
    // This would integrate with webpack-bundle-analyzer in a real implementation
    // For now, we'll provide mock data for demonstration
    
    const mockBundleInfo: BundleInfo = {
      totalSize: 2.1 * 1024 * 1024, // 2.1MB
      gzippedSize: 650 * 1024, // 650KB
      chunks: [
        {
          name: 'main',
          size: 800 * 1024,
          modules: ['react', 'react-dom', 'next'],
        },
        {
          name: 'vendor',
          size: 600 * 1024,
          modules: ['@tanstack/react-query', 'recharts', 'lucide-react'],
        },
        {
          name: 'ui',
          size: 400 * 1024,
          modules: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
        },
        {
          name: 'lazy-components',
          size: 300 * 1024,
          modules: ['dashboard-charts', 'application-forms'],
        },
      ],
      dependencies: [
        {
          name: 'react',
          size: 42 * 1024,
          version: '18.3.1',
          treeshakeable: false,
        },
        {
          name: '@tanstack/react-query',
          size: 85 * 1024,
          version: '4.40.1',
          treeshakeable: true,
        },
        {
          name: 'recharts',
          size: 120 * 1024,
          version: '2.15.1',
          treeshakeable: true,
        },
        {
          name: 'lucide-react',
          size: 15 * 1024,
          version: '0.475.0',
          treeshakeable: true,
        },
      ],
    };

    // Simulate async analysis
    setTimeout(() => resolve(mockBundleInfo), 100);
  });
}

/**
 * Get bundle optimization recommendations
 */
export function getBundleOptimizationTips(bundleInfo: BundleInfo): string[] {
  const tips: string[] = [];
  
  // Check total bundle size
  if (bundleInfo.totalSize > 3 * 1024 * 1024) {
    tips.push('Bundle size is large (>3MB). Consider code splitting and lazy loading.');
  }
  
  // Check gzip ratio
  const compressionRatio = bundleInfo.gzippedSize / bundleInfo.totalSize;
  if (compressionRatio > 0.4) {
    tips.push('Poor compression ratio. Consider removing duplicate code and optimizing assets.');
  }
  
  // Check for large dependencies
  const largeDeps = bundleInfo.dependencies.filter(dep => dep.size > 100 * 1024);
  if (largeDeps.length > 0) {
    tips.push(`Large dependencies detected: ${largeDeps.map(d => d.name).join(', ')}. Consider alternatives or lazy loading.`);
  }
  
  // Check for non-treeshakeable dependencies
  const nonTreeshakeable = bundleInfo.dependencies.filter(dep => !dep.treeshakeable);
  if (nonTreeshakeable.length > 0) {
    tips.push(`Non-treeshakeable dependencies: ${nonTreeshakeable.map(d => d.name).join(', ')}. Consider using ES modules versions.`);
  }
  
  // Check chunk distribution
  const mainChunk = bundleInfo.chunks.find(chunk => chunk.name === 'main');
  if (mainChunk && mainChunk.size > 1024 * 1024) {
    tips.push('Main chunk is large (>1MB). Consider moving vendor code to separate chunks.');
  }
  
  return tips;
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

/**
 * Calculate bundle metrics
 */
export function calculateBundleMetrics(bundleInfo: BundleInfo) {
  const compressionRatio = (bundleInfo.gzippedSize / bundleInfo.totalSize) * 100;
  const largestChunk = bundleInfo.chunks.reduce((largest, chunk) => 
    chunk.size > largest.size ? chunk : largest
  );
  const totalDependencies = bundleInfo.dependencies.length;
  const treeshakeableDeps = bundleInfo.dependencies.filter(dep => dep.treeshakeable).length;
  
  return {
    totalSize: formatFileSize(bundleInfo.totalSize),
    gzippedSize: formatFileSize(bundleInfo.gzippedSize),
    compressionRatio: `${compressionRatio.toFixed(1)}%`,
    largestChunk: {
      name: largestChunk.name,
      size: formatFileSize(largestChunk.size),
    },
    dependencyStats: {
      total: totalDependencies,
      treeshakeable: treeshakeableDeps,
      percentage: `${((treeshakeableDeps / totalDependencies) * 100).toFixed(1)}%`,
    },
  };
}

/**
 * Performance monitoring utilities
 */
export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: Map<string, number[]> = new Map();

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  startTiming(label: string): void {
    if (typeof window !== 'undefined' && window.performance) {
      window.performance.mark(`${label}-start`);
    }
  }

  endTiming(label: string): number {
    if (typeof window !== 'undefined' && window.performance) {
      window.performance.mark(`${label}-end`);
      window.performance.measure(label, `${label}-start`, `${label}-end`);
      
      const measure = window.performance.getEntriesByName(label)[0];
      const duration = measure.duration;
      
      // Store metric
      if (!this.metrics.has(label)) {
        this.metrics.set(label, []);
      }
      this.metrics.get(label)!.push(duration);
      
      return duration;
    }
    return 0;
  }

  getAverageTime(label: string): number {
    const times = this.metrics.get(label);
    if (!times || times.length === 0) return 0;
    
    return times.reduce((sum, time) => sum + time, 0) / times.length;
  }

  getAllMetrics(): Record<string, { average: number; count: number; latest: number }> {
    const result: Record<string, { average: number; count: number; latest: number }> = {};
    
    for (const [label, times] of this.metrics.entries()) {
      result[label] = {
        average: this.getAverageTime(label),
        count: times.length,
        latest: times[times.length - 1] || 0,
      };
    }
    
    return result;
  }

  clearMetrics(): void {
    this.metrics.clear();
    if (typeof window !== 'undefined' && window.performance) {
      window.performance.clearMarks();
      window.performance.clearMeasures();
    }
  }
}