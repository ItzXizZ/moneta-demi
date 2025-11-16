import NetworkCanvas from '@/components/NetworkCanvas';

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black p-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-white mb-2">
          Interactive Network Graph
        </h1>
        <p className="text-gray-400 text-sm">
          Drag circles to move them • Double-click to send a signal
        </p>
      </div>
      <NetworkCanvas />
    </div>
  );
}
