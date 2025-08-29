/**
 * Feature Flag Hook
 * Provides reactive feature flag evaluation and A/B testing
 */

import { useEffect, useState, useCallback } from 'react';
import { featureFlagManager, FeatureFlagResult } from '@/lib/feature-flags/feature-flags';

export function useFeatureFlag(flagKey: string) {
  const [result, setResult] = useState<FeatureFlagResult>(() => 
    featureFlagManager.evaluate(flagKey)
  );

  useEffect(() => {
    // Subscribe to flag changes
    const unsubscribe = featureFlagManager.subscribe(flagKey, (newResult) => {
      setResult(newResult);
    });

    // Get initial value
    setResult(featureFlagManager.evaluate(flagKey));

    return unsubscribe;
  }, [flagKey]);

  // Track exposure when flag is accessed
  useEffect(() => {
    if (result.enabled) {
      featureFlagManager.trackFlagExposure(flagKey, result.variant);
    }
  }, [flagKey, result.enabled, result.variant]);

  return {
    isEnabled: result.enabled,
    variant: result.variant,
    config: result.config,
  };
}

export function useFeatureFlags(flagKeys: string[]) {
  const [results, setResults] = useState<Record<string, FeatureFlagResult>>(() => {
    const initial: Record<string, FeatureFlagResult> = {};
    flagKeys.forEach(key => {
      initial[key] = featureFlagManager.evaluate(key);
    });
    return initial;
  });

  useEffect(() => {
    const unsubscribes: (() => void)[] = [];

    flagKeys.forEach(flagKey => {
      const unsubscribe = featureFlagManager.subscribe(flagKey, (newResult) => {
        setResults(prev => ({
          ...prev,
          [flagKey]: newResult,
        }));
      });
      unsubscribes.push(unsubscribe);

      // Get initial value
      setResults(prev => ({
        ...prev,
        [flagKey]: featureFlagManager.evaluate(flagKey),
      }));
    });

    return () => {
      unsubscribes.forEach(unsubscribe => unsubscribe());
    };
  }, [flagKeys]);

  // Track exposures
  useEffect(() => {
    Object.entries(results).forEach(([flagKey, result]) => {
      if (result.enabled) {
        featureFlagManager.trackFlagExposure(flagKey, result.variant);
      }
    });
  }, [results]);

  const isEnabled = useCallback((flagKey: string) => {
    return results[flagKey]?.enabled || false;
  }, [results]);

  const getVariant = useCallback((flagKey: string) => {
    return results[flagKey]?.variant || null;
  }, [results]);

  const getConfig = useCallback((flagKey: string) => {
    return results[flagKey]?.config || null;
  }, [results]);

  return {
    results,
    isEnabled,
    getVariant,
    getConfig,
  };
}

// Hook for A/B testing with automatic variant selection
export function useABTest(flagKey: string, variants: string[]) {
  const { isEnabled, variant } = useFeatureFlag(flagKey);
  
  const selectedVariant = isEnabled && variant && variants.includes(variant) 
    ? variant 
    : variants[0]; // Default to first variant

  return {
    isEnabled,
    variant: selectedVariant,
    isVariant: (variantKey: string) => selectedVariant === variantKey,
  };
}

// Hook for gradual rollouts
export function useGradualRollout(flagKey: string) {
  const { isEnabled, config } = useFeatureFlag(flagKey);
  
  return {
    isEnabled,
    rolloutPercentage: config?.rolloutPercentage || 0,
    isInRollout: isEnabled,
  };
}