import { motion } from 'framer-motion';
import { Droplets, HeartPulse, Moon, Scale } from 'lucide-react';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/components/ui/tabs';
import { WeightTab } from '@/components/health/WeightTab';
import { WaterTab } from '@/components/health/WaterTab';
import { SleepTab } from '@/components/health/SleepTab';
import { HeartRateTab } from '@/components/health/HeartRateTab';

const TABS = [
    { id: 'weight', label: 'Weight', Icon: Scale },
    { id: 'water', label: 'Water', Icon: Droplets },
    { id: 'sleep', label: 'Sleep', Icon: Moon },
    { id: 'heart-rate', label: 'Heart Rate', Icon: HeartPulse },
] as const;

export default function HealthPage() {
    return (
        <div className="space-y-6">
            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
            >
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    Health
                </h1>
                <p className="text-sm text-muted-foreground">
                    Track your weight, hydration, sleep, and heart rate over time.
                </p>
            </motion.div>

            <Tabs defaultValue="weight" className="space-y-6">
                <TabsList className="grid w-full grid-cols-4 sm:w-fit">
                    {TABS.map(({ id, label, Icon }) => (
                        <TabsTrigger key={id} value={id} className="gap-1.5">
                            <Icon className="h-4 w-4" />
                            <span className="hidden sm:inline">{label}</span>
                        </TabsTrigger>
                    ))}
                </TabsList>

                <TabsContent value="weight" className="mt-0">
                    <WeightTab />
                </TabsContent>
                <TabsContent value="water" className="mt-0">
                    <WaterTab />
                </TabsContent>
                <TabsContent value="sleep" className="mt-0">
                    <SleepTab />
                </TabsContent>
                <TabsContent value="heart-rate" className="mt-0">
                    <HeartRateTab />
                </TabsContent>
            </Tabs>
        </div>
    );
}
