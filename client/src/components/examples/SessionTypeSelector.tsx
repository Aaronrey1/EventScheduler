import { useState } from 'react';
import SessionTypeSelector from '../SessionTypeSelector';

export default function SessionTypeSelectorExample() {
  const [selectedType, setSelectedType] = useState<"one-to-one" | "group" | null>(null);
  
  return (
    <div className="p-6 max-w-2xl">
      <SessionTypeSelector 
        selectedType={selectedType} 
        onSelect={(type) => {
          setSelectedType(type);
          console.log('Selected session type:', type);
        }} 
      />
    </div>
  );
}
