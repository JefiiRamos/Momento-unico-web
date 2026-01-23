'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, MapPin } from 'lucide-react';
import { toast } from 'react-toastify';

interface AddressInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  required?: boolean;
}

declare global {
  interface Window {
    google: any;
  }
}

export function AddressInput({
  value,
  onChange,
  placeholder = 'Digite o endereço ou busque por CEP',
  disabled = false,
  id,
  required = false,
}: AddressInputProps) {
  const [cep, setCep] = useState('');
  const [searchingCep, setSearchingCep] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<any>(null);
  const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false);
  const scriptLoadedRef = useRef(false);

  // Função para inicializar o autocomplete
  const initializeAutocomplete = useCallback(() => {
    if (!window.google?.maps?.places) {
      console.log('Google Maps Places API ainda não está disponível');
      return;
    }

    if (!inputRef.current) {
      console.log('Input ref ainda não está disponível');
      return;
    }

    // Se já existe um autocomplete, destruir antes de criar um novo
    if (autocompleteRef.current) {
      try {
        window.google.maps.event.clearInstanceListeners(autocompleteRef.current);
      } catch (e) {
        // Ignorar erros ao limpar listeners
      }
      autocompleteRef.current = null;
    }

    try {
      const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, {
        componentRestrictions: { country: 'br' },
        fields: ['formatted_address', 'address_components', 'geometry'],
        types: ['address'],
      });

      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        if (place.formatted_address) {
          onChange(place.formatted_address);
        }
      });

      autocompleteRef.current = autocomplete;
      console.log('✅ Autocomplete do Google Maps inicializado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao inicializar autocomplete:', error);
    }
  }, [onChange]);

  // Carregar Google Maps API
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Verificar se já está carregado
    if (window.google?.maps?.places) {
      console.log('Google Maps já está carregado');
      setGoogleMapsLoaded(true);
      // Aguardar um pouco para garantir que o DOM está pronto
      const timer = setTimeout(() => {
        initializeAutocomplete();
      }, 300);
      return () => clearTimeout(timer);
    }

    // Verificar se o script já foi adicionado
    const existingScript = document.querySelector('script[src*="maps.googleapis.com"]') as HTMLScriptElement;
    if (existingScript) {
      console.log('Script do Google Maps já existe, aguardando carregamento...');
      
      const checkGoogleMaps = () => {
        if (window.google?.maps?.places) {
          console.log('Google Maps carregado via script existente');
          setGoogleMapsLoaded(true);
          scriptLoadedRef.current = true;
          setTimeout(() => {
            initializeAutocomplete();
          }, 300);
        } else {
          setTimeout(checkGoogleMaps, 100);
        }
      };

      // Verificar se já está carregado
      if (window.google?.maps?.places) {
        checkGoogleMaps();
      } else {
        // Aguardar o evento de load
        existingScript.addEventListener('load', checkGoogleMaps);
        // Também verificar periodicamente caso o evento não dispare
        checkGoogleMaps();
      }
      return;
    }

    // Carregar o script do Google Maps
    // No Next.js, variáveis NEXT_PUBLIC_* são expostas no cliente automaticamente
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
    
    if (!apiKey) {
      console.warn('⚠️ NEXT_PUBLIC_GOOGLE_MAPS_API_KEY não configurada.');
      console.warn('💡 Para habilitar o autocomplete do Google Maps:');
      console.warn('   1. Adicione NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=sua_chave no arquivo .env.local');
      console.warn('   2. Obtenha uma chave em: https://console.cloud.google.com/google/maps-apis');
      console.warn('   3. Reinicie o servidor de desenvolvimento');
      console.warn('   A busca por CEP continuará funcionando normalmente.');
      return;
    }

    console.log('Carregando Google Maps API...');
    scriptLoadedRef.current = true;
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&language=pt-BR&region=BR`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      console.log('Script do Google Maps carregado, inicializando autocomplete...');
      // Aguardar um pouco para garantir que a API está totalmente carregada
      setTimeout(() => {
        if (window.google?.maps?.places) {
          setGoogleMapsLoaded(true);
          initializeAutocomplete();
        } else {
          console.error('Google Maps Places API não está disponível após carregar o script');
        }
      }, 300);
    };
    script.onerror = () => {
      console.error('❌ Erro ao carregar Google Maps API');
      scriptLoadedRef.current = false;
    };
    document.head.appendChild(script);
  }, [initializeAutocomplete]);

  // Inicializar autocomplete quando o input estiver disponível e Google Maps carregado
  useEffect(() => {
    if (googleMapsLoaded && inputRef.current) {
      // Aguardar um pouco para garantir que o input está totalmente renderizado
      const timer = setTimeout(() => {
        initializeAutocomplete();
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [googleMapsLoaded, initializeAutocomplete]);

  // Re-inicializar autocomplete se o input mudar (ex: quando o componente é re-renderizado)
  useEffect(() => {
    if (googleMapsLoaded && inputRef.current && autocompleteRef.current) {
      // Verificar se o autocomplete ainda está vinculado ao input correto
      const timer = setTimeout(() => {
        if (inputRef.current && !autocompleteRef.current) {
          initializeAutocomplete();
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [value, googleMapsLoaded, initializeAutocomplete]);

  // Buscar endereço por CEP usando ViaCEP
  const searchByCep = async () => {
    const cleanCep = cep.replace(/\D/g, '');
    
    if (cleanCep.length !== 8) {
      toast.error('CEP deve conter 8 dígitos');
      return;
    }

    setSearchingCep(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await response.json();

      if (data.erro) {
        toast.error('CEP não encontrado');
        return;
      }

      const address = `${data.logradouro || ''}, ${data.bairro || ''}, ${data.localidade || ''} - ${data.uf || ''}`.replace(/^,\s*|,\s*$/g, '');
      
      if (address.trim()) {
        onChange(address);
        toast.success('Endereço encontrado!');
      } else {
        toast.error('CEP encontrado mas sem endereço completo');
      }
    } catch (error) {
      console.error('Erro ao buscar CEP:', error);
      toast.error('Erro ao buscar CEP. Tente novamente.');
    } finally {
      setSearchingCep(false);
    }
  };

  const handleCepKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      searchByCep();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            ref={inputRef}
            id={id}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            required={required}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2 w-[280px]">
          <Input
            type="text"
            placeholder="Buscar por CEP"
            value={cep}
            onChange={(e) => {
              const cleanValue = e.target.value.replace(/\D/g, '');
              if (cleanValue.length <= 8) {
                setCep(cleanValue.replace(/(\d{5})(\d)/, '$1-$2'));
              }
            }}
            onKeyDown={handleCepKeyDown}
            disabled={disabled || searchingCep}
            maxLength={9}
            className="w-[140px]"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={searchByCep}
            disabled={disabled || searchingCep || cep.replace(/\D/g, '').length !== 8}
            className="flex-shrink-0"
          >
            {searchingCep ? (
              <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
      {googleMapsLoaded && (
        <p className="text-xs text-muted-foreground">
          💡 Digite o endereço para ver sugestões ou busque por CEP
        </p>
      )}
    </div>
  );
}
