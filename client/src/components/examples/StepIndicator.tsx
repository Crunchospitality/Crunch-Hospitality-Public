import StepIndicator from '../StepIndicator';

export default function StepIndicatorExample() {
  return (
    <div className="space-y-6">
      <StepIndicator 
        currentStep={2}
        totalSteps={3}
        steps={["Upload Menus", "Review", "Generate"]}
      />
    </div>
  );
}
