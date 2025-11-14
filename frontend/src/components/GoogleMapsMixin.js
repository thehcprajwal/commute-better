export const GoogleMapsMixin = {
  data() {
    return {
      googleMapsLoaded: false,
      selectedPlaces: {
        home: null,
        work: null
      },
      autocompleteInstances: {
        home: null,
        work: null
      }
    }
  },
  methods: {
    async initializeAutocomplete(inputId, field) {
      try {
        // Load Google Maps API if not already loaded
        if (!window.google || !window.google.maps) {
          await this.loadGoogleMapsAPI();
        }

        const input = document.getElementById(inputId);
        if (!input) {
          console.warn(`Input element with id '${inputId}' not found`);
          return;
        }

        // Create autocomplete instance
        const autocomplete = new google.maps.places.Autocomplete(input, {
          types: ['geocode'],
          fields: ['place_id', 'formatted_address', 'geometry']
        });

        // Add listener for place selection
        autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace();
          if (place.geometry) {
            this.selectedPlaces[field] = {
              address: place.formatted_address,
              coordinates: {
                latitude: place.geometry.location.lat(),
                longitude: place.geometry.location.lng()
              },
              placeId: place.place_id
            };

            // Update form data with coordinates string
            this.formData[field + 'Address'] = `${place.geometry.location.lat()},${place.geometry.location.lng()}`;

            console.log(`Selected ${field} place:`, this.selectedPlaces[field]);
          }
        });

        this.autocompleteInstances[field] = autocomplete;
        this.googleMapsLoaded = true;
      } catch (error) {
        console.error('Error initializing autocomplete:', error);
        this.googleMapsLoaded = false;
      }
    },

    async loadGoogleMapsAPI() {
      return new Promise((resolve, reject) => {
        if (window.google && window.google.maps) {
          resolve();
          return;
        }

        const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
        if (!apiKey) {
          reject(new Error('Google Maps API key not found. Please set VITE_GOOGLE_MAPS_API_KEY in your environment variables.'));
          return;
        }

        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
        script.async = true;
        script.defer = true;

        script.onload = () => {
          resolve();
        };

        script.onerror = () => {
          reject(new Error('Failed to load Google Maps API'));
        };

        document.head.appendChild(script);
      });
    },

    async geocodeAddress(address) {
      return new Promise((resolve, reject) => {
        if (!window.google || !window.google.maps) {
          reject(new Error('Google Maps API not loaded'));
          return;
        }

        const geocoder = new google.maps.Geocoder();
        geocoder.geocode({ address: address }, (results, status) => {
          if (status === 'OK' && results[0]) {
            const location = results[0].geometry.location;
            resolve({
              latitude: location.lat(),
              longitude: location.lng(),
              formattedAddress: results[0].formatted_address
            });
          } else {
            reject(new Error(`Geocoding failed: ${status}`));
          }
        });
      });
    }
  }
};
