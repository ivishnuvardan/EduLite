import { FaqAssistant } from '@/components/ai/FaqAssistant';

export default function AiAssistantPage() {
  return (
    <div className="flex flex-col items-center">
        {/* Page title could be here if needed, but FaqAssistant already has a title */}
        {/* <h1 className="text-3xl font-headline font-bold tracking-tight text-primary mb-6">AI Assistant</h1> */}
      <FaqAssistant />
    </div>
  );
}
