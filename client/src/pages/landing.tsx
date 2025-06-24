import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Scale, Shield, Users, Search, FileText, BarChart, ArrowRight, CheckCircle } from "lucide-react";
import { Link } from "wouter";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-legal-primary to-blue-700">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <Scale className="w-8 h-8 text-white" />
            <h1 className="text-2xl font-bold text-white">BD Agents Québec</h1>
          </div>
          <div className="space-x-4">
            <Link href="/login">
              <Button variant="outline" className="text-white border-white hover:bg-white hover:text-legal-primary">
                Connexion
              </Button>
            </Link>
            <Link href="/onboarding">
              <Button className="bg-white text-legal-primary hover:bg-gray-100">
                Inscription
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-4xl font-bold text-white mb-4">
            BD Agents Québec
          </h2>
          <p className="text-lg text-blue-100 mb-8">
            Outil de travail pour avocats criminalistes
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/onboarding">
              <Button size="lg" className="bg-white text-legal-primary hover:bg-gray-100">
                Inscription
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-legal-primary">
                Connexion
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Access Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold text-white mb-4">
              Accès Restreint
            </h3>
            <p className="text-blue-100">
              Réservé aux avocats membres du Barreau du Québec
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-white/10 backdrop-blur border-white/20">
              <CardHeader>
                <Search className="w-6 h-6 text-white mb-2" />
                <CardTitle className="text-white text-lg">Recherche d'Agents</CardTitle>
                <CardDescription className="text-blue-100">
                  Base de données avec filtres par nom, matricule, département
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-white/10 backdrop-blur border-white/20">
              <CardHeader>
                <FileText className="w-6 h-6 text-white mb-2" />
                <CardTitle className="text-white text-lg">Dossiers Judiciaires</CardTitle>
                <CardDescription className="text-blue-100">
                  Gestion des documents PDF et liens entre cas
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-white/10 backdrop-blur border-white/20">
              <CardHeader>
                <Users className="w-6 h-6 text-white mb-2" />
                <CardTitle className="text-white text-lg">Commentaires</CardTitle>
                <CardDescription className="text-blue-100">
                  Annotations professionnelles avec niveaux de gravité
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-white/10 backdrop-blur border-white/20">
              <CardHeader>
                <BarChart className="w-6 h-6 text-white mb-2" />
                <CardTitle className="text-white text-lg">Statistiques</CardTitle>
                <CardDescription className="text-blue-100">
                  Analyses et tendances pour identifier les patterns
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Verification Process */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold text-white mb-4">
              Inscription et Vérification
            </h3>
          </div>

          <Card className="bg-white/10 backdrop-blur border-white/20">
            <CardContent className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div>
                  <div className="mx-auto w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mb-3">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <h4 className="text-white font-medium mb-2">1. Inscription</h4>
                  <p className="text-blue-100 text-sm">Informations du Barreau</p>
                </div>
                <div>
                  <div className="mx-auto w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mb-3">
                    <Shield className="w-6 h-6 text-white" />
                  </div>
                  <h4 className="text-white font-medium mb-2">2. Vérification</h4>
                  <p className="text-blue-100 text-sm">Validation automatique</p>
                </div>
                <div>
                  <div className="mx-auto w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mb-3">
                    <CheckCircle className="w-6 h-6 text-white" />
                  </div>
                  <h4 className="text-white font-medium mb-2">3. Activation</h4>
                  <p className="text-blue-100 text-sm">Accès sous 24-48h</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>



      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t border-white/20">
        <div className="text-center text-blue-100 text-sm">
          <p>&copy; 2025 BD Agents Québec. Outil de travail pour avocats criminalistes.</p>
        </div>
      </footer>
    </div>
  );
}