export const translations = {
  en: {
    // Location Selection
    selectLocation: "Select Your Location",
    selectLocationDesc: "Choose your region to get started",
    costaRica: "Costa Rica",
    florida: "Florida",
    continue: "Continue",
    
    // Bottom Navigation
    accounts: "Accounts",
    upload: "Upload",
    documents: "Documents",
    
    // Accounts Page
    myAccounts: "My Accounts",
    addAccount: "Add Account",
    noAccounts: "No accounts yet",
    noAccountsDesc: "Create your first account to start tracking visits",
    accountName: "Account Name",
    accountType: "Account Type",
    lastVisit: "Last Visit",
    never: "Never",
    fineDining: "Fine Dining",
    casualDining: "Casual Dining",
    bar: "Bar",
    hotel: "Hotel",
    restaurant: "Restaurant",
    
    // Upload Page
    newVisit: "New Visit",
    uploadMenus: "Upload client menus",
    accountInfo: "Account Info",
    uploadMenusStep: "Upload Menus",
    generate: "Generate",
    selectAccount: "Select Account",
    selectAccountPlaceholder: "Choose an account...",
    createNewAccount: "Create New Account",
    enterAccountName: "Enter account name",
    next: "Next",
    back: "Back",
    foodMenu: "Food Menu",
    foodMenuOptional: "Food Menu (Optional)",
    cocktailMenu: "Cocktail Menu",
    cocktailMenuOptional: "Cocktail Menu (Optional)",
    additionalDocs: "Additional Documents",
    additionalDocsOptional: "Additional Documents (Optional)",
    dragDropPDF: "Drag and drop PDF files here, or click to browse",
    readyToGenerate: "Ready to Generate",
    readyToGenerateDesc: "We'll analyze the uploaded menus against your spirit catalog to create personalized pitch recommendations",
    account: "Account",
    generatePitch: "Generate Pitch",
    analyzing: "Analyzing...",
    
    // Documents Page
    companyDocuments: "Company Documents",
    uploadDocument: "Upload Document",
    noDocuments: "No documents",
    noDocumentsDesc: "Upload your spirit catalog and sales materials",
    documentTitle: "Document Title",
    category: "Category",
    spiritCatalog: "Spirit Catalog",
    priceList: "Price List",
    salesMaterial: "Sales Material",
    uploadFile: "Upload File",
    cancel: "Cancel",
    
    // Summary Page
    visitSummary: "Visit Summary",
    pitchRecommendations: "Pitch Recommendations",
    pourCostAnalysis: "Pour Cost Analysis",
    menuAnalysis: "Menu Analysis",
    currentSpirits: "Current Spirits",
    pricePoints: "Price Points",
    foodPairings: "Food Pairings",
    profitability: "Profitability",
    
    // Pour Cost Table
    spirit: "Spirit",
    cocktail: "Cocktail",
    pourSize: "Pour Size",
    pourCost: "Pour Cost",
    percentage: "Percentage",
    status: "Status",
    optimal: "Optimal",
    high: "High",
    low: "Low",
    oz: "oz",
  },
  es: {
    // Location Selection
    selectLocation: "Selecciona Tu Ubicación",
    selectLocationDesc: "Elige tu región para comenzar",
    costaRica: "Costa Rica",
    florida: "Florida",
    continue: "Continuar",
    
    // Bottom Navigation
    accounts: "Cuentas",
    upload: "Subir",
    documents: "Documentos",
    
    // Accounts Page
    myAccounts: "Mis Cuentas",
    addAccount: "Agregar Cuenta",
    noAccounts: "No hay cuentas aún",
    noAccountsDesc: "Crea tu primera cuenta para comenzar a rastrear visitas",
    accountName: "Nombre de la Cuenta",
    accountType: "Tipo de Cuenta",
    lastVisit: "Última Visita",
    never: "Nunca",
    fineDining: "Restaurante Fino",
    casualDining: "Restaurante Casual",
    bar: "Bar",
    hotel: "Hotel",
    restaurant: "Restaurante",
    
    // Upload Page
    newVisit: "Nueva Visita",
    uploadMenus: "Subir menús del cliente",
    accountInfo: "Información de la Cuenta",
    uploadMenusStep: "Subir Menús",
    generate: "Generar",
    selectAccount: "Seleccionar Cuenta",
    selectAccountPlaceholder: "Elegir una cuenta...",
    createNewAccount: "Crear Nueva Cuenta",
    enterAccountName: "Ingresar nombre de la cuenta",
    next: "Siguiente",
    back: "Atrás",
    foodMenu: "Menú de Comida",
    foodMenuOptional: "Menú de Comida (Opcional)",
    cocktailMenu: "Menú de Cócteles",
    cocktailMenuOptional: "Menú de Cócteles (Opcional)",
    additionalDocs: "Documentos Adicionales",
    additionalDocsOptional: "Documentos Adicionales (Opcional)",
    dragDropPDF: "Arrastra y suelta archivos PDF aquí, o haz clic para buscar",
    readyToGenerate: "Listo para Generar",
    readyToGenerateDesc: "Analizaremos los menús subidos contra tu catálogo de licores para crear recomendaciones personalizadas",
    account: "Cuenta",
    generatePitch: "Generar Propuesta",
    analyzing: "Analizando...",
    
    // Documents Page
    companyDocuments: "Documentos de la Empresa",
    uploadDocument: "Subir Documento",
    noDocuments: "No hay documentos",
    noDocumentsDesc: "Sube tu catálogo de licores y materiales de venta",
    documentTitle: "Título del Documento",
    category: "Categoría",
    spiritCatalog: "Catálogo de Licores",
    priceList: "Lista de Precios",
    salesMaterial: "Material de Ventas",
    uploadFile: "Subir Archivo",
    cancel: "Cancelar",
    
    // Summary Page
    visitSummary: "Resumen de la Visita",
    pitchRecommendations: "Recomendaciones de Venta",
    pourCostAnalysis: "Análisis de Costo por Copa",
    menuAnalysis: "Análisis del Menú",
    currentSpirits: "Licores Actuales",
    pricePoints: "Puntos de Precio",
    foodPairings: "Maridajes de Comida",
    profitability: "Rentabilidad",
    
    // Pour Cost Table
    spirit: "Licor",
    cocktail: "Cóctel",
    pourSize: "Tamaño de Copa",
    pourCost: "Costo por Copa",
    percentage: "Porcentaje",
    status: "Estado",
    optimal: "Óptimo",
    high: "Alto",
    low: "Bajo",
    oz: "oz",
  },
};

export type TranslationKey = keyof typeof translations.en;

export function t(key: TranslationKey, language: "en" | "es"): string {
  return translations[language][key] || key;
}
