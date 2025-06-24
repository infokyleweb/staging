import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Scale, ArrowRight, AlertCircle, Clock } from "lucide-react";
import { Link } from "wouter";

const loginSchema = z.object({
  email: z.string().email("Adresse courriel invalide"),
  password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [accountStatus, setAccountStatus] = useState<'pending' | 'rejected' | null>(null);
  const { toast } = useToast();

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      return apiRequest("POST", "/api/auth/login", data);
    },
    onSuccess: (data) => {
      if (data.status === 'pending_verification') {
        setAccountStatus('pending');
      } else if (data.status === 'rejected') {
        setAccountStatus('rejected');
      } else {
        window.location.href = "/";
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

  const onSubmit = (data: LoginForm) => {
    loginMutation.mutate(data);
  };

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
              <div className="space-x-2">
                <Button variant="outline" onClick={() => setAccountStatus(null)}>
                  Retour
                </Button>
                <Link href="/onboarding">
                  <Button className="bg-legal-primary hover:bg-blue-700">
                    Nouvelle demande
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-legal-primary to-blue-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo/Header */}
        <div className="text-center">
          <div className="mx-auto w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4">
            <Scale className="w-8 h-8 text-legal-primary" />
          </div>
          <h1 className="text-2xl font-bold text-white">BD Agents Québec</h1>
          <p className="text-blue-100 mt-2">
            Plateforme pour avocats criminalistes
          </p>
        </div>

        {/* Login Card */}
        <Card>
          <CardHeader>
            <CardTitle>Connexion</CardTitle>
            <CardDescription>
              Accédez à votre compte professionnel
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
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
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mot de passe</FormLabel>
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder="••••••••" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full bg-legal-primary hover:bg-blue-700"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending ? "Connexion..." : "Se connecter"}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </form>
            </Form>

            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="text-center space-y-2">
                <p className="text-sm text-gray-600">
                  Pas encore inscrit ?
                </p>
                <Link href="/onboarding">
                  <Button variant="outline" className="w-full">
                    Créer un compte avocat
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-blue-100 text-sm">
          <p>
            Réservé aux avocats membres du Barreau du Québec
          </p>
        </div>
      </div>
    </div>
  );
}