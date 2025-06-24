import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { CheckCircle, Clock, AlertCircle, Users, Shield, Scale, ArrowRight, FileCheck } from "lucide-react";

const registrationSchema = z.object({
  email: z.string().email("Adresse courriel invalide"),
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  barreauNumber: z.string().min(4, "Le numéro du Barreau doit contenir au moins 4 caractères"),
  phone: z.string().optional(),
  firmName: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  postalCode: z.string().regex(/^[A-Za-z]\d[A-Za-z] \d[A-Za-z]\d$/, "Code postal invalide (ex: H1A 1A1)").optional(),
  specializations: z.array(z.string()).optional(),
  bio: z.string().optional(),
});

type RegistrationForm = z.infer<typeof registrationSchema>;

const specializations = [
  "Droit criminel et pénal",
  "Droit de la défense",
  "Droit des jeunes",
  "Droit de la circulation",
  "Droit disciplinaire",
  "Appels criminels",
  "Crimes économiques",
  "Crimes contre la personne",
  "Stupéfiants",
  "Conduite avec facultés affaiblies"
];

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedSpecializations, setSelectedSpecializations] = useState<string[]>([]);
  const { toast } = useToast();

  const form = useForm<RegistrationForm>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      barreauNumber: "",
      phone: "",
      firmName: "",
      address: "",
      city: "",
      postalCode: "",
      specializations: [],
      bio: "",
    },
  });

  const registrationMutation = useMutation({
    mutationFn: async (data: RegistrationForm) => {
      return apiRequest("POST", "/api/auth/register", {
        ...data,
        specializations: selectedSpecializations,
      });
    },
    onSuccess: () => {
      setCurrentStep(4);
      toast({
        title: "Inscription réussie",
        description: "Votre demande d'inscription a été soumise pour vérification.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erreur d'inscription",
        description: "Une erreur est survenue lors de l'inscription. Veuillez réessayer.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RegistrationForm) => {
    registrationMutation.mutate(data);
  };

  const handleSpecializationToggle = (specialization: string) => {
    setSelectedSpecializations(prev => 
      prev.includes(specialization)
        ? prev.filter(s => s !== specialization)
        : [...prev, specialization]
    );
  };

  if (currentStep === 4) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-legal-primary to-blue-700 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <CardTitle className="text-2xl">Inscription Soumise</CardTitle>
            <CardDescription>
              Votre demande d'inscription est en cours de vérification
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Prochaines étapes :</h4>
              <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800">
                <li>Vérification de votre statut au Barreau du Québec</li>
                <li>Validation de vos informations professionnelles</li>
                <li>Activation de votre compte (24-48h)</li>
                <li>Réception d'un courriel de confirmation</li>
              </ol>
            </div>
            
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-4">
                Vous recevrez un courriel dès que votre compte sera activé.
              </p>
              <Button 
                onClick={() => window.location.href = "/"}
                className="bg-legal-primary hover:bg-blue-700"
              >
                Retour à la page d'accueil
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-legal-primary to-blue-700">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-4">
            Rejoignez BD Agents Québec
          </h1>
          <p className="text-blue-100 max-w-2xl mx-auto">
            Plateforme dédiée aux avocats criminalistes pour le suivi des profils d'agents de police
          </p>
        </div>

        {/* Progress Steps */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="flex items-center justify-between">
            {[
              { step: 1, title: "Informations", icon: Users },
              { step: 2, title: "Vérification", icon: Shield },
              { step: 3, title: "Profil", icon: Scale }
            ].map(({ step, title, icon: Icon }) => (
              <div key={step} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  currentStep >= step
                    ? "bg-white text-legal-primary border-white"
                    : "bg-transparent text-white border-white/50"
                }`}>
                  {currentStep > step ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                </div>
                <span className={`ml-2 text-sm font-medium ${
                  currentStep >= step ? "text-white" : "text-white/70"
                }`}>
                  {title}
                </span>
                {step < 3 && (
                  <ArrowRight className="w-4 h-4 text-white/50 mx-4" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>
                {currentStep === 1 && "Informations Personnelles"}
                {currentStep === 2 && "Vérification Professionnelle"}
                {currentStep === 3 && "Profil Professionnel"}
              </CardTitle>
              <CardDescription>
                {currentStep === 1 && "Entrez vos informations de base"}
                {currentStep === 2 && "Validation de votre statut d'avocat"}
                {currentStep === 3 && "Complétez votre profil professionnel"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {currentStep === 1 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Prénom *</FormLabel>
                              <FormControl>
                                <Input placeholder="Jean" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="lastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Nom *</FormLabel>
                              <FormControl>
                                <Input placeholder="Tremblay" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Adresse courriel *</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="jean.tremblay@cabinet.ca" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Téléphone</FormLabel>
                            <FormControl>
                              <Input placeholder="(514) 123-4567" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {currentStep === 2 && (
                    <div className="space-y-6">
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <div className="flex items-center space-x-2">
                          <AlertCircle className="w-5 h-5 text-yellow-600" />
                          <h4 className="font-medium text-yellow-800">Vérification Requise</h4>
                        </div>
                        <p className="text-sm text-yellow-700 mt-2">
                          Votre statut sera vérifié automatiquement via le répertoire du{" "}
                          <a 
                            href="https://www.barreau.qc.ca/fr/trouver-un-avocat/" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="underline font-medium"
                          >
                            Barreau du Québec
                          </a>
                        </p>
                      </div>

                      <FormField
                        control={form.control}
                        name="barreauNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Numéro du Barreau *</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="123456" 
                                {...field}
                                className="font-mono"
                              />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-gray-500">
                              Votre numéro d'identification au Barreau du Québec
                            </p>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="firmName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cabinet/Firme</FormLabel>
                            <FormControl>
                              <Input placeholder="Cabinet Tremblay & Associés" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="city"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Ville</FormLabel>
                              <FormControl>
                                <Input placeholder="Montréal" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="postalCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Code postal</FormLabel>
                              <FormControl>
                                <Input placeholder="H1A 1A1" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  )}

                  {currentStep === 3 && (
                    <div className="space-y-6">
                      <div>
                        <Label className="text-base font-medium">Spécialisations</Label>
                        <p className="text-sm text-gray-600 mb-3">
                          Sélectionnez vos domaines d'expertise en droit criminel
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {specializations.map((spec) => (
                            <div
                              key={spec}
                              onClick={() => handleSpecializationToggle(spec)}
                              className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                                selectedSpecializations.includes(spec)
                                  ? "border-legal-primary bg-blue-50 text-legal-primary"
                                  : "border-gray-200 hover:border-gray-300"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm">{spec}</span>
                                {selectedSpecializations.includes(spec) && (
                                  <CheckCircle className="w-4 h-4" />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3">
                          {selectedSpecializations.map((spec) => (
                            <Badge key={spec} variant="secondary" className="mr-2 mb-2">
                              {spec}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <FormField
                        control={form.control}
                        name="bio"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Présentation professionnelle</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Décrivez brièvement votre expérience et votre approche en droit criminel..."
                                className="resize-none"
                                rows={4}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  <div className="flex justify-between pt-6">
                    {currentStep > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setCurrentStep(currentStep - 1)}
                      >
                        Précédent
                      </Button>
                    )}
                    {currentStep < 3 ? (
                      <Button
                        type="button"
                        onClick={() => setCurrentStep(currentStep + 1)}
                        className="bg-legal-primary hover:bg-blue-700 ml-auto"
                      >
                        Suivant
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        disabled={registrationMutation.isPending}
                        className="bg-legal-primary hover:bg-blue-700 ml-auto"
                      >
                        {registrationMutation.isPending ? "Inscription..." : "Finaliser l'inscription"}
                        <FileCheck className="w-4 h-4 ml-2" />
                      </Button>
                    )}
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}