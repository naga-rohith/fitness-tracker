import { api, unwrap } from './client';
import type { ConnectedDevice, IntegrationProvider } from '@/types/integration.types';

export const integrationsApi = {
    async listProviders() {
        const res = await api.get('/integrations/providers');
        return unwrap<{ providers: IntegrationProvider[] }>(res).providers;
    },

    async connectMockDevice(payload: { type: string; vendor: string; model?: string }) {
        const res = await api.post('/integrations/mock-connect', payload);
        return unwrap<{ device: ConnectedDevice }>(res).device;
    },
};
