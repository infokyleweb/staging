import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Scale, ArrowRight, AlertCircle, Clock, Eye, EyeOff, Shield, Smartphone, Mail } from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Adresse courriel invalide"),
  password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères"),
});

const registrationSchema = z.object({
  email: z.string().email("Adresse courriel invalide"),
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  barreauNumber: z.string().min(4, "Le numéro du Barreau doit contenir au moins 4 caractères"),
  phone: z.string().min(1, "Le numéro de téléphone est requis"),
  firmName: z.string().optional(),
  password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères"),
});

const twoFactorSchema = z.object({
  code: z.string().length(6, "Le code doit contenir exactement 6 chiffres"),
});

type LoginForm = z.infer<typeof loginSchema>;
type RegistrationForm = z.infer<typeof registrationSchema>;
type TwoFactorForm = z.infer<typeof twoFactorSchema>;

interface TwoFactorData {
  userId: number;
  method: 'email' | 'sms';
  destination: string;
  expiresIn: number;
}

export default function LoginPage() {
  const [accountStatus, setAccountStatus] = useState<'pending' | 'rejected' | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [twoFactorData, setTwoFactorData] = useState<TwoFactorData | null>(null);
  const [countdown, setCountdown] = useState(0);
  const { toast } = useToast();

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const registrationForm = useForm<RegistrationForm>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      barreauNumber: "",
      phone: "",
      firmName: "",
      password: "",
    },
  });

  const twoFactorForm = useForm<TwoFactorForm>({
    resolver: zodResolver(twoFactorSchema),
    defaultValues: {
      code: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      return apiRequest("POST", "/api/auth/login", data);
    },
    onSuccess: (data) => {
      if (data.require2FA) {
        // Set 2FA data and show 2FA form
        setTwoFactorData({
          userId: data.userId,
          method: data.method,
          destination: data.destination,
          expiresIn: data.expiresIn
        });
        setCountdown(data.expiresIn);
        
        // Start countdown timer
        const timer = setInterval(() => {
          setCountdown(prev => {
            if (prev <= 1) {
              clearInterval(timer);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
        
        toast({
          title: "Code de vérification envoyé",
          description: `Un code a été envoyé à ${data.destination}`,
        });
      } else if (data.status === 'pending_verification') {
        setAccountStatus('pending');
      } else if (data.status === 'rejected') {
        setAccountStatus('rejected');
      } else {
        // Direct login success (shouldn't happen with 2FA enabled)
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
        window.location.href = "/database";
      }
    },
    onError: (error) => {
      toast({
        title: "Erreur de connexion",
        description: "Adresse courriel ou mot de passe incorrect.",
        variant: "destructive",
      });
    },
  });

  const adminLoginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      return apiRequest("POST", "/api/auth/admin-login", data);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "Connexion admin réussie",
        description: "Bienvenue dans l'interface d'administration",
      });
      window.location.href = "/database";
    },
    onError: (error: any) => {
      toast({
        title: "Erreur de connexion",
        description: error.message || "Impossible de se connecter en tant qu'administrateur",
        variant: "destructive",
      });
    },
  });

  const registrationMutation = useMutation({
    mutationFn: async (data: RegistrationForm) => {
      return apiRequest("POST", "/api/auth/register", data);
    },
    onSuccess: () => {
      setAccountStatus('pending');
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

  const verify2FAMutation = useMutation({
    mutationFn: async (data: TwoFactorForm) => {
      if (!twoFactorData) throw new Error("No 2FA session");
      return apiRequest("POST", "/api/auth/verify-2fa", {
        userId: twoFactorData.userId,
        code: data.code,
      });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      setTwoFactorData(null);
      setCountdown(0);
      toast({
        title: "Connexion réussie",
        description: data.securityNotice,
      });
      window.location.href = "/database";
    },
    onError: (error: any) => {
      console.error("2FA verification error:", error);
      toast({
        title: "Code invalide",
        description: error.message || "Le code de vérification est invalide ou expiré",
        variant: "destructive",
      });
      twoFactorForm.reset();
    },
  });

  const resend2FAMutation = useMutation({
    mutationFn: async () => {
      if (!twoFactorData) throw new Error("No 2FA session");
      return apiRequest("POST", "/api/auth/resend-2fa", {
        userId: twoFactorData.userId,
      });
    },
    onSuccess: (data) => {
      setCountdown(data.expiresIn);
      
      // Restart countdown timer
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      toast({
        title: "Nouveau code envoyé",
        description: `Un nouveau code a été envoyé à ${data.destination}`,
      });
    },
    onError: (error: any) => {
      console.error("2FA resend error:", error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible de renvoyer le code",
        variant: "destructive",
      });
    },
  });

  const onLoginSubmit = (data: LoginForm) => {
    loginMutation.mutate(data);
  };

  const onRegistrationSubmit = (data: RegistrationForm) => {
    registrationMutation.mutate(data);
  };

  const on2FASubmit = (data: TwoFactorForm) => {
    verify2FAMutation.mutate(data);
  };

  const handleResend2FA = () => {
    resend2FAMutation.mutate();
  };

  // Show 2FA verification screen
  if (twoFactorData) {
    const formatTime = (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
      <div className="min-h-screen bg-gradient-to-br from-legal-primary to-blue-700 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <Shield className="w-8 h-8 text-blue-600" />
            </div>
            <CardTitle className="text-xl">Vérification à Deux Facteurs</CardTitle>
            <CardDescription>
              Entrez le code de vérification reçu
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                {twoFactorData.method === 'email' ? (
                  <Mail className="w-4 h-4 text-blue-600" />
                ) : (
                  <Smartphone className="w-4 h-4 text-blue-600" />
                )}
                <span className="text-sm font-medium text-blue-800">
                  {twoFactorData.method === 'email' ? 'Email' : 'SMS'}
                </span>
              </div>
              <p className="text-sm text-blue-700">
                Code envoyé à: <span className="font-mono">{twoFactorData.destination}</span>
              </p>
              <p className="text-xs text-blue-600 mt-1">
                Expire dans: <span className="font-mono">{formatTime(countdown)}</span>
              </p>
            </div>

            <Form {...twoFactorForm}>
              <form onSubmit={twoFactorForm.handleSubmit(on2FASubmit)} className="space-y-4">
                <FormField
                  control={twoFactorForm.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Code de vérification</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Entrez le code à 6 chiffres"
                          maxLength={6}
                          className="text-center text-lg tracking-widest font-mono"
                          autoComplete="one-time-code"
                          inputMode="numeric"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={verify2FAMutation.isPending}
                >
                  {verify2FAMutation.isPending ? "Vérification..." : "Vérifier le code"}
                </Button>
              </form>
            </Form>

            <div className="text-center space-y-2">
              <p className="text-sm text-gray-600">
                Vous n'avez pas reçu le code ?
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleResend2FA}
                disabled={resend2FAMutation.isPending || countdown > 0}
              >
                {resend2FAMutation.isPending ? "Envoi..." : "Renvoyer le code"}
              </Button>
              <div className="mt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setTwoFactorData(null);
                    setCountdown(0);
                  }}
                >
                  Retour à la connexion
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (accountStatus === 'pending') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-legal-primary to-blue-700 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
            <CardTitle className="text-xl">Compte en Attente</CardTitle>
            <CardDescription>
              Votre compte est en cours de vérification
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800">
                Votre inscription a été reçue et est actuellement en cours de vérification 
                par notre équipe. Vous recevrez un courriel dès que votre compte sera activé.
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-4">
                Ce processus prend généralement 24 à 48 heures.
              </p>
              <Button variant="outline" onClick={() => setAccountStatus(null)}>
                Retour à la connexion
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (accountStatus === 'rejected') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-legal-primary to-blue-700 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <CardTitle className="text-xl">Demande Refusée</CardTitle>
            <CardDescription>
              Votre demande d'inscription n'a pas été approuvée
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-800">
                Votre demande d'inscription n'a pas pu être validée. Cela peut être dû à :
              </p>
              <ul className="list-disc list-inside text-sm text-red-700 mt-2 space-y-1">
                <li>Numéro du Barreau non trouvé ou invalide</li>
                <li>Informations incomplètes ou incorrectes</li>
                <li>Statut d'avocat non actif</li>
              </ul>
            </div>
            <div className="text-center space-y-2">
              <p className="text-sm text-gray-600">
                Contactez notre support pour plus d'informations.
              </p>
              <Button variant="outline" onClick={() => setAccountStatus(null)}>
                Retour
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-legal-primary to-blue-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="flex items-center justify-center mb-4">
            <Scale className="h-8 w-8 text-white mr-2" />
            <h1 className="text-3xl font-bold text-white">Agents</h1>
          </div>

        </div>
        {/* Logo/Header */}
        <div className="text-center">
          <div className="mx-auto w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4">
            <Scale className="w-8 h-8 text-legal-primary" />
          </div>
          <h1 className="text-2xl font-bold text-white">BD Agents Québec</h1>
          <p className="text-gray-900 font-bold mt-2 text-lg bg-white/80 rounded px-3 py-1">
            Plateforme pour avocats criminalistes
          </p>
        </div>

        {/* Login/Registration Card */}
        <Card>
          <CardHeader>
            <CardTitle>Accès Professionnel</CardTitle>
            <CardDescription>
              Connexion et inscription pour avocats
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Connexion</TabsTrigger>
                <TabsTrigger value="register">Inscription</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login" className="space-y-4">
                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                    <FormField
                      control={loginForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Adresse courriel</FormLabel>
                          <FormControl>
                            <Input 
                              type="email" 
                              placeholder="votre@courriel.ca" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={loginForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mot de passe</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input 
                                type={showPassword ? "text" : "password"} 
                                placeholder="••••••••" 
                                {...field}
                                className="pr-10"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowPassword(!showPassword)}
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-2">
                      <Button
                        type="submit"
                        className="w-full bg-legal-primary hover:bg-blue-700"
                        disabled={loginMutation.isPending}
                      >
                        {loginMutation.isPending ? "Connexion..." : "Se connecter"}
                      </Button>
                      
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full text-sm"
                        disabled={adminLoginMutation.isPending}
                        onClick={() => {
                          const email = loginForm.getValues("email");
                          const password = loginForm.getValues("password");
                          if (email && password) {
                            adminLoginMutation.mutate({ email, password });
                          } else {
                            toast({
                              title: "Erreur",
                              description: "Veuillez remplir tous les champs",
                              variant: "destructive",
                            });
                          }
                        }}
                      >
                        {adminLoginMutation.isPending ? "Connexion admin..." : "Accès Administrateur"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </TabsContent>

              <TabsContent value="register" className="space-y-4">
                <Form {...registrationForm}>
                  <form onSubmit={registrationForm.handleSubmit(onRegistrationSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={registrationForm.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Prénom</FormLabel>
                            <FormControl>
                              <Input placeholder="Jean" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registrationForm.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nom</FormLabel>
                            <FormControl>
                              <Input placeholder="Tremblay" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={registrationForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Adresse courriel</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="jean.tremblay@cabinet.ca" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={registrationForm.control}
                      name="barreauNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Numéro du Barreau</FormLabel>
                          <FormControl>
                            <Input placeholder="123456" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={registrationForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Numéro de téléphone</FormLabel>
                          <FormControl>
                            <Input placeholder="514-555-0123" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={registrationForm.control}
                      name="firmName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cabinet/Firme (optionnel)</FormLabel>
                          <FormControl>
                            <Input placeholder="Cabinet Tremblay & Associés" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={registrationForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mot de passe</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input 
                                type={showRegisterPassword ? "text" : "password"} 
                                placeholder="••••••••" 
                                {...field}
                                className="pr-10"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                              >
                                {showRegisterPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      className="w-full bg-legal-primary hover:bg-blue-700"
                      disabled={registrationMutation.isPending}
                    >
                      {registrationMutation.isPending ? "Inscription..." : "S'inscrire"}
                    </Button>
                  </form>
                </Form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-base font-bold">
          <p className="text-gray-900 bg-white/90 rounded px-4 py-2 inline-block">
            Réservé aux avocats membres du Barreau du Québec
          </p>
        </div>
      </div>
    </div>
  );
}