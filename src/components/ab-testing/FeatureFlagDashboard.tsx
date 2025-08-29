/**
 * Feature Flag Management Dashboard
 * Admin interface for managing feature flags and A/B tests
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { featureFlagManager, FeatureFlag } from '@/lib/feature-flags/feature-flags';
import { Flag, Users, TrendingUp, Settings, Plus, Edit, Trash2, Eye } from 'lucide-react';

interface FeatureFlagDashboardProps {
  className?: string;
}

export function FeatureFlagDashboard({ className }: FeatureFlagDashboardProps) {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [selectedFlag, setSelectedFlag] = useState<FeatureFlag | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  useEffect(() => {
    loadFlags();
  }, []);

  const loadFlags = async () => {
    try {
      const allFlags = await featureFlagManager.getAllFlags();
      setFlags(allFlags);
    } catch (error) {
      console.error('Failed to load feature flags:', error);
    }
  };

  const handleToggleFlag = async (flagId: string, enabled: boolean) => {
    try {
      await featureFlagManager.updateFlag(flagId, { enabled });
      await loadFlags();
    } catch (error) {
      console.error('Failed to toggle flag:', error);
    }
  };

  const handleDeleteFlag = async (flagId: string) => {
    try {
      await featureFlagManager.deleteFlag(flagId);
      await loadFlags();
    } catch (error) {
      console.error('Failed to delete flag:', error);
    }
  };

  const getStatusBadge = (flag: FeatureFlag) => {
    if (!flag.enabled) return <Badge variant="secondary">Disabled</Badge>;
    if (flag.rolloutPercentage === 100) return <Badge variant="default">Active</Badge>;
    return <Badge variant="outline">Rolling Out ({flag.rolloutPercentage}%)</Badge>;
  };

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Feature Flags</h1>
          <p className="text-muted-foreground">Manage feature flags and A/B tests</p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Flag
        </Button>
      </div>

      <Tabs defaultValue="flags" className="space-y-4">
        <TabsList>
          <TabsTrigger value="flags">
            <Flag className="h-4 w-4 mr-2" />
            Flags
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <TrendingUp className="h-4 w-4 mr-2" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="flags" className="space-y-4">
          <div className="grid gap-4">
            {flags.map((flag) => (
              <Card key={flag.key}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div>
                    <CardTitle className="text-base">{flag.name}</CardTitle>
                    <CardDescription>{flag.description}</CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getStatusBadge(flag)}
                    <Switch
                      checked={flag.enabled}
                      onCheckedChange={(enabled) => handleToggleFlag(flag.key, enabled)}
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-1">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          All users
                        </span>
                      </div>
                      {flag.rolloutPercentage < 100 && (
                        <div className="flex items-center space-x-2">
                          <Progress value={flag.rolloutPercentage} className="w-20" />
                          <span className="text-sm text-muted-foreground">
                            {flag.rolloutPercentage}%
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedFlag(flag);
                          setIsEditDialogOpen(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteFlag(flag.key)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Feature Flag Analytics</CardTitle>
              <CardDescription>
                Performance metrics and usage statistics for your feature flags
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Analytics dashboard coming soon</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Flag Dialog */}
      <CreateFlagDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSuccess={loadFlags}
      />

      {/* Edit Flag Dialog */}
      {selectedFlag && (
        <EditFlagDialog
          flag={selectedFlag}
          open={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
          onSuccess={loadFlags}
        />
      )}
    </div>
  );
}

interface CreateFlagDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

function CreateFlagDialog({ open, onOpenChange, onSuccess }: CreateFlagDialogProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    enabled: false,
    rolloutPercentage: 0,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await featureFlagManager.createFlag({
        key: formData.name.toLowerCase().replace(/\s+/g, '-'),
        ...formData,
      });
      onSuccess();
      onOpenChange(false);
      setFormData({
        name: '',
        description: '',
        enabled: false,
        rolloutPercentage: 0,
      });
    } catch (error) {
      console.error('Failed to create flag:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Feature Flag</DialogTitle>
          <DialogDescription>
            Create a new feature flag to control feature rollouts
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Feature name"
              required
            />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe what this feature does"
            />
          </div>
          <div>
            <Label htmlFor="rollout">Rollout Percentage</Label>
            <Input
              id="rollout"
              type="number"
              min="0"
              max="100"
              value={formData.rolloutPercentage}
              onChange={(e) => setFormData({ ...formData, rolloutPercentage: parseInt(e.target.value) })}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="enabled"
              checked={formData.enabled}
              onCheckedChange={(enabled) => setFormData({ ...formData, enabled })}
            />
            <Label htmlFor="enabled">Enable immediately</Label>
          </div>
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Flag</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface EditFlagDialogProps {
  flag: FeatureFlag;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

function EditFlagDialog({ flag, open, onOpenChange, onSuccess }: EditFlagDialogProps) {
  const [formData, setFormData] = useState({
    name: flag.name,
    description: flag.description,
    enabled: flag.enabled,
    rolloutPercentage: flag.rolloutPercentage,
  });

  useEffect(() => {
    setFormData({
      name: flag.name,
      description: flag.description,
      enabled: flag.enabled,
      rolloutPercentage: flag.rolloutPercentage,
    });
  }, [flag]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await featureFlagManager.updateFlag(flag.key, formData);
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to update flag:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Feature Flag</DialogTitle>
          <DialogDescription>
            Update the configuration for {flag.name}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="edit-name">Name</Label>
            <Input
              id="edit-name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="edit-description">Description</Label>
            <Textarea
              id="edit-description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="edit-rollout">Rollout Percentage</Label>
            <Input
              id="edit-rollout"
              type="number"
              min="0"
              max="100"
              value={formData.rolloutPercentage}
              onChange={(e) => setFormData({ ...formData, rolloutPercentage: parseInt(e.target.value) })}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="edit-enabled"
              checked={formData.enabled}
              onCheckedChange={(enabled) => setFormData({ ...formData, enabled })}
            />
            <Label htmlFor="edit-enabled">Enabled</Label>
          </div>
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Update Flag</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}