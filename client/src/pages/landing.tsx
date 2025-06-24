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
        <div className="max-w-4xl mx-auto">
          <h2 className="text-5xl font-bold text-white mb-6">
            Base de Données des Agents de Police du Québec
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Plateforme professionnelle pour avocats criminalistes permettant le suivi et l'analyse 
            des profils d'agents de police dans le cadre de procédures judiciaires.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/onboarding">
              <Button size="lg" className="bg-white text-legal-primary hover:bg-gray-100">
                Commencer l'inscription
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/aide">
              <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-legal-primary">
                En savoir plus
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h3 className="text-3xl font-bold text-white mb-4">
            Fonctionnalités Professionnelles
          </h3>
          <p className="text-blue-100 max-w-2xl mx-auto">
            Outils spécialisés pour la recherche, l'analyse et la documentation des profils d'agents
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <Card className="bg-white/10 backdrop-blur border-white/20">
            <CardHeader>
              <Search className="w-8 h-8 text-white mb-2" />
              <CardTitle className="text-white">Recherche Avancée</CardTitle>
              <CardDescription className="text-blue-100">
                Recherche par nom, matricule, corps de police et période d'activité
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-blue-100 text-sm space-y-2">
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Filtres multiples</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Recherche en temps réel</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Historique des recherches</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur border-white/20">
            <CardHeader>
              <FileText className="w-8 h-8 text-white mb-2" />
              <CardTitle className="text-white">Dossiers Judiciaires</CardTitle>
              <CardDescription className="text-blue-100">
                Gestion complète des documents et témoignages de cour
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-blue-100 text-sm space-y-2">
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Documents PDF sécurisés</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Liens entre dossiers</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Chronologie des cas</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur border-white/20">
            <CardHeader>
              <Users className="w-8 h-8 text-white mb-2" />
              <CardTitle className="text-white">Commentaires Professionnels</CardTitle>
              <CardDescription className="text-blue-100">
                Système d'annotations par des avocats certifiés
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-blue-100 text-sm space-y-2">
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Niveaux de gravité</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Traçabilité complète</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Modération professionnelle</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur border-white/20">
            <CardHeader>
              <BarChart className="w-8 h-8 text-white mb-2" />
              <CardTitle className="text-white">Statistiques & Tendances</CardTitle>
              <CardDescription className="text-blue-100">
                Analyses et rapports pour identifier les patterns
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-blue-100 text-sm space-y-2">
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Tableaux de bord</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Rapports automatisés</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Alertes de tendances</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur border-white/20">
            <CardHeader>
              <Shield className="w-8 h-8 text-white mb-2" />
              <CardTitle className="text-white">Sécurité & Conformité</CardTitle>
              <CardDescription className="text-blue-100">
                Protection des données et respect de la déontologie
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-blue-100 text-sm space-y-2">
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Chiffrement des données</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Audit des accès</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Conformité PIPEDA</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur border-white/20">
            <CardHeader>
              <Scale className="w-8 h-8 text-white mb-2" />
              <CardTitle className="text-white">Validation Professionnelle</CardTitle>
              <CardDescription className="text-blue-100">
                Accès réservé aux membres du Barreau du Québec
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-blue-100 text-sm space-y-2">
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Vérification automatique</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Statut avocat actif</li>
                <li className="flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Modération par pairs</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Registration Process */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h3 className="text-3xl font-bold text-white mb-4">
              Processus d'Inscription Sécurisé
            </h3>
            <p className="text-blue-100">
              Vérification automatique via le répertoire du Barreau du Québec
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: 1, title: "Inscription", desc: "Informations personnelles et professionnelles", icon: Users },
              { step: 2, title: "Vérification", desc: "Validation automatique du statut d'avocat", icon: Shield },
              { step: 3, title: "Activation", desc: "Activation du compte sous 24-48h", icon: CheckCircle },
              { step: 4, title: "Accès", desc: "Accès complet à la plateforme", icon: Scale }
            ].map(({ step, title, desc, icon: Icon }) => (
              <div key={step} className="text-center">
                <div className="mx-auto w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-4">
                  <Icon className="w-8 h-8 text-white" />
                </div>
                <h4 className="text-white font-semibold mb-2">{step}. {title}</h4>
                <p className="text-blue-100 text-sm">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto text-center">
          <h3 className="text-3xl font-bold text-white mb-4">
            Rejoignez la Communauté Professionnelle
          </h3>
          <p className="text-blue-100 mb-8">
            Accédez aux outils spécialisés pour votre pratique en droit criminel
          </p>
          <div className="space-y-4">
            <Link href="/onboarding">
              <Button size="lg" className="bg-white text-legal-primary hover:bg-gray-100 w-full sm:w-auto">
                Créer mon compte avocat
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <p className="text-blue-100 text-sm">
              Réservé aux avocats membres du Barreau du Québec
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t border-white/20">
        <div className="text-center text-blue-100 text-sm">
          <p>&copy; 2025 BD Agents Québec. Plateforme professionnelle pour avocats criminalistes.</p>
          <p className="mt-2">
            Conformément aux normes du Barreau du Québec et aux lois sur la protection des données.
          </p>
        </div>
      </footer>
    </div>
  );
}